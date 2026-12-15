<?php

namespace Tests\Feature\Api\Workspaces;

use App\Models\BoardTemplate;
use App\Models\KnowledgebaseCategory;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvite;
use Illuminate\Support\Facades\Mail;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class WorkspaceIsolationTest extends ApiTestCase
{
    public function test_task_reference_is_stable_and_uses_workspace_permissions(): void
    {
        $owner = User::factory()->create();
        $workspace = Workspace::factory()->create(['name' => 'CTS', 'user_id' => $owner->id]);
        [$board, $list, $task] = $this->createBoard($workspace);
        $reference = "CTS-{$task->id}";
        $workspace->update(['name' => 'Renamed project']);

        Passport::actingAs($owner);
        $this->getJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists")
            ->assertOk()->assertJsonFragment(['reference' => $reference]);
        $this->getJson("/tasks/{$reference}")->assertOk()
            ->assertJsonPath('uuid', $task->uuid)
            ->assertJsonPath('reference', $reference)
            ->assertJsonPath('board.uuid', $board->uuid)
            ->assertJsonPath('list_name', $list->name);
        $this->getJson("/tasks/{$task->uuid}")->assertOk()->assertJsonPath('reference', $reference);
        $this->getJson("/tasks/OTHER-{$task->id}")->assertNotFound();

        Passport::actingAs(User::factory()->create());
        $this->getJson("/tasks/{$reference}")->assertNotFound();
    }

    public function test_invited_members_can_access_only_their_shared_workspace(): void
    {
        Mail::fake();
        $owner = User::factory()->create();
        $cts = Workspace::factory()->create(['name' => 'CTS', 'user_id' => $owner->id]);
        $private = Workspace::factory()->create(['name' => 'Private project', 'user_id' => $owner->id]);
        [$ctsBoard, $ctsList, $ctsTask] = $this->createBoard($cts);
        [$privateBoard, $privateList, $privateTask] = $this->createBoard($private);
        $comment = $privateTask->comments()->create(['user_id' => $owner->id, 'comment' => 'Private comment']);
        $attachment = $privateTask->attachments()->create([
            'user_id' => $owner->id,
            'original_name' => 'private.txt',
            'storage_path' => 'private.txt',
            'size_bytes' => 1,
        ]);
        $category = $this->createCategory($private);
        $knowledgebase = $category->knowledgebases()->create(['name' => 'Private guide']);
        $item = $knowledgebase->knowledgebaseItems()->create(['name' => 'Private notes']);
        $template = BoardTemplate::create(['name' => 'Private template', 'user_id' => $owner->id]);

        foreach (User::factory()->count(2)->create() as $recipient) {
            $invite = WorkspaceInvite::create([
                'email' => $recipient->email,
                'workspace_id' => $cts->id,
                'user_id' => $owner->id,
                'expires_at' => now()->addWeek(),
            ]);
            Passport::actingAs($recipient);

            $this->postJson('/workspace-members/accept-invite', ['invite' => $invite->uuid])->assertOk();
            $this->getJson('/workspaces')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.uuid', $cts->uuid);
            $this->getJson("/workspaces/{$cts->uuid}")->assertOk();
            $this->getJson("/workspaces/{$cts->uuid}/members")->assertOk();
            $this->getJson("/boards/{$cts->uuid}")->assertOk()->assertJsonFragment(['uuid' => $ctsBoard->uuid]);
            $this->getJson("/boards/{$cts->uuid}/{$ctsBoard->uuid}/boardLists")->assertOk()
                ->assertJsonFragment(['uuid' => $ctsList->uuid])->assertJsonFragment(['uuid' => $ctsTask->uuid]);
            $this->getJson("/tasks/{$ctsTask->uuid}")->assertOk();

            foreach ([
                "/workspaces/{$private->uuid}",
                "/workspaces/{$private->uuid}/members",
                "/boards/{$private->uuid}",
                "/boards/{$cts->uuid}/{$privateBoard->uuid}/boardLists",
                "/tasks/{$privateTask->uuid}",
                "/tasks/{$privateTask->uuid}/comments",
                "/tasks/{$ctsTask->uuid}/attachments/{$attachment->uuid}/content",
                "/tasks/{$privateTask->uuid}/attachments/{$attachment->uuid}/content",
                "/knowledgebase/{$private->uuid}/categories",
                "/knowledgebase/{$cts->uuid}/categories/{$category->uuid}",
                "/knowledgebase/{$cts->uuid}/{$category->uuid}/knowledgebases/{$knowledgebase->uuid}/items/{$item->uuid}",
                "/board-templates/{$template->uuid}",
            ] as $path) {
                $this->getJson($path)->assertNotFound();
            }

            $this->deleteJson("/workspaces/{$private->uuid}")->assertNotFound();
            $this->deleteJson("/workspaces/{$cts->uuid}")->assertNotFound();
            $this->deleteJson("/tasks/{$ctsTask->uuid}/comments/{$comment->uuid}")->assertNotFound();
            $this->postJson("/boards/{$cts->uuid}/{$ctsBoard->uuid}/{$privateList->uuid}/tasks", [
                'name' => 'New task',
            ])->assertNotFound();
        }

        $this->assertNotSoftDeleted($private);
        $this->assertNotSoftDeleted($comment);
    }

    public function test_board_and_knowledgebase_writes_stay_within_the_selected_workspace(): void
    {
        $owner = User::factory()->create();
        $member = User::factory()->create();
        $cts = Workspace::factory()->create(['user_id' => $owner->id]);
        $private = Workspace::factory()->create(['user_id' => $owner->id]);
        $cts->members()->create(['user_id' => $member->id]);
        [$ctsBoard, $ctsList, $ctsTask] = $this->createBoard($cts);
        [, $privateList, $privateTask] = $this->createBoard($private);
        $targetList = $ctsBoard->boardLists()->create(['name' => 'Review', 'position' => 2]);
        $category = $this->createCategory($private);
        $template = BoardTemplate::create(['name' => 'Private template', 'user_id' => $owner->id]);
        Passport::actingAs($member);

        $boardPath = "/boards/{$cts->uuid}/{$ctsBoard->uuid}";
        $this->postJson("$boardPath/boardLists/reorder", ['boardLists' => [$targetList->uuid, $privateList->uuid]])
            ->assertNotFound();
        $this->postJson("$boardPath/boardLists/{$ctsList->uuid}/reorder-tasks", ['uuids' => [$privateTask->uuid]])
            ->assertNotFound();
        $this->postJson("$boardPath/boardLists/move-task", [
            'fromListUuId' => $ctsList->uuid,
            'toListUuId' => $targetList->uuid,
            'fromListUuIds' => [],
            'toListUuIds' => [$ctsTask->uuid, $privateTask->uuid],
        ])->assertNotFound();
        $this->putJson("/tasks/{$ctsTask->uuid}", [
            'name' => $ctsTask->name,
            'board_list' => $privateList->uuid,
            'assigned_to' => 'current user',
        ])->assertNotFound();
        $this->postJson("/knowledgebase/{$cts->uuid}/categories", [
            'name' => 'New category',
            'parent_uuid' => $category->uuid,
        ])->assertNotFound();
        $this->postJson("/boards/{$cts->uuid}", [
            'name' => 'New board',
            'description' => '',
            'board_template_uuid' => $template->uuid,
        ])->assertNotFound();

        $this->assertSame($ctsList->id, $ctsTask->fresh()->board_list_id);
        $this->assertSame($privateList->id, $privateTask->fresh()->board_list_id);
        $this->assertSame(2, $targetList->fresh()->position);
        $this->assertDatabaseCount('boards', 2);
        $this->assertDatabaseCount('knowledgebase_categories', 1);
    }

    private function createBoard(Workspace $workspace): array
    {
        $board = $workspace->boards()->create(['name' => 'Project board', 'user_id' => $workspace->user_id]);
        $list = $board->boardLists()->create(['name' => 'Ready', 'position' => 1]);
        $task = $list->tasks()->create(['name' => 'Project task', 'user_id' => $workspace->user_id]);

        return [$board, $list, $task];
    }

    private function createCategory(Workspace $workspace): KnowledgebaseCategory
    {
        $category = new KnowledgebaseCategory();
        $category->name = 'Private category';
        $category->workspace()->associate($workspace);
        $category->saveOrFail();

        return $category;
    }
}
