<?php

namespace Tests\Feature\Api\Tasks;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Notifications\TaskNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class TaskFeaturesTest extends ApiTestCase
{
    private User $user;
    private User $member;
    private Workspace $workspace;
    private Board $board;
    private BoardList $todo;
    private BoardList $done;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->member = User::factory()->create();
        $this->workspace = Workspace::factory()->create(['user_id' => $this->user->id, 'name' => 'Acme']);
        WorkspaceMember::factory()->create(['workspace_id' => $this->workspace->id, 'user_id' => $this->member->id]);
        $this->board = Board::factory()->create(['workspace_id' => $this->workspace->id, 'user_id' => $this->user->id]);
        $this->todo = BoardList::factory()->create(['board_id' => $this->board->id, 'name' => 'To do', 'position' => 1]);
        $this->done = BoardList::factory()->create(['board_id' => $this->board->id, 'name' => 'Done', 'position' => 2]);
        Passport::actingAs($this->user);
    }

    private function task(string $name, array $attributes = []): Task
    {
        return Task::factory()->create([
            'board_list_id' => $this->todo->id,
            'user_id' => $this->user->id,
            'assigned_to' => $this->user->id,
            'name' => $name,
            'description' => null,
            ...$attributes,
        ]);
    }

    private function move(Task $task, BoardList $to): void
    {
        $task->refresh();
        $this->postJson("/boards/{$this->workspace->uuid}/{$this->board->uuid}/boardLists/move-task", [
            'fromListUuId' => $task->boardList->uuid,
            'toListUuId' => $to->uuid,
            'fromListUuIds' => [],
            'toListUuIds' => [$task->uuid],
        ])->assertOk();
    }

    public function test_due_dates_are_saved_shown_on_the_calendar_and_found_when_overdue(): void
    {
        $task = $this->task('Renew certificate');
        $payload = ['name' => $task->name, 'board_list' => $this->todo->uuid, 'due_date' => '2020-05-04'];

        $this->putJson("/tasks/{$task->uuid}", $payload)->assertOk()->assertJsonPath('due_date', '2020-05-04');
        $this->putJson("/tasks/{$task->uuid}", [...$payload, 'due_date' => 'soon'])->assertUnprocessable();
        $this->getJson('/calendar?from=2020-05-01&to=2020-05-31')->assertOk()->assertJsonPath('0.name', 'Renew certificate');
        $this->getJson('/search?due=overdue')->assertOk()->assertJsonCount(1, 'data');
        $this->move($task, $this->done);
        $this->getJson('/search?due=overdue')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_finishing_a_repeating_task_creates_the_next_one_only_once(): void
    {
        $task = $this->task('Check backups', ['due_date' => now()->toDateString(), 'recurrence' => 'weekly']);
        $task->checklistItems()->create(['text' => 'Restore a file', 'is_done' => true, 'position' => 1]);

        $this->move($task, $this->done);
        $this->move($task, $this->todo);
        $this->move($task, $this->done);

        $copies = Task::query()->where('name', 'Check backups')->orderBy('id')->get();
        $this->assertCount(2, $copies);
        $this->assertNull($copies[0]->recurrence);
        $this->assertSame('weekly', $copies[1]->recurrence);
        $this->assertSame($this->todo->id, $copies[1]->board_list_id);
        $this->assertSame(now()->addWeek()->toDateString(), $copies[1]->due_date->toDateString());
        $this->assertFalse($copies[1]->checklistItems()->first()->is_done);
    }

    public function test_labels_checklists_links_and_history(): void
    {
        $task = $this->task('Ship it');
        $blocker = $this->task('Get sign off');
        $base = "/workspaces/{$this->workspace->uuid}/labels";

        $label = $this->postJson($base, ['name' => 'Tech debt', 'color' => '#e5484d'])->assertCreated()->json('uuid');
        $this->postJson($base, ['name' => 'Tech debt', 'color' => '#e5484d'])->assertUnprocessable();
        $this->putJson("/tasks/{$task->uuid}/labels", ['labels' => [$label]])->assertOk();

        $item = $this->postJson("/tasks/{$task->uuid}/checklist", ['text' => 'Write notes'])->assertCreated()->json('uuid');
        $this->putJson("/tasks/{$task->uuid}/checklist/{$item}", ['is_done' => true])->assertOk()->assertJsonPath('is_done', true);

        $this->postJson("/tasks/{$task->uuid}/links", ['reference' => $blocker->reference(), 'type' => 'blocked_by'])->assertCreated();
        $this->postJson("/tasks/{$blocker->uuid}/links", ['reference' => $task->reference(), 'type' => 'related'])->assertUnprocessable();

        $this->getJson("/tasks/{$task->uuid}")->assertOk()
            ->assertJsonPath('labels.0.name', 'Tech debt')
            ->assertJsonPath('checklist.0.is_done', true)
            ->assertJsonPath('links.0.type', 'blocked_by');
        $this->getJson("/tasks/{$blocker->uuid}")->assertJsonPath('links.0.type', 'blocks');
        $this->getJson("/tasks/{$task->uuid}/activity")->assertOk()->assertJsonFragment(['action' => 'linked']);

        $lists = "/boards/{$this->workspace->uuid}/{$this->board->uuid}/boardLists";
        $this->getJson($lists)->assertOk()->assertJsonPath('0.tasks.0.open_blockers_count', 1)->assertJsonPath('0.tasks.0.checklist_done_count', 1);
        $this->move($blocker, $this->done);
        $this->getJson($lists)->assertJsonPath('0.tasks.0.open_blockers_count', 0);

        $this->deleteJson("{$base}/{$label}")->assertNoContent();
        $this->assertSame(0, $task->labels()->count());
    }

    public function test_archiving_hides_work_without_deleting_it(): void
    {
        $task = $this->task('Old idea');
        $board = "/boards/{$this->workspace->uuid}/{$this->board->uuid}";

        $this->postJson("{$board}/boardLists/{$this->todo->uuid}/archive-tasks")->assertOk()->assertJsonPath('archived', 1);
        $this->getJson("{$board}/boardLists")->assertJsonCount(0, '0.tasks');
        $this->getJson('/my-work')->assertJsonCount(0, 'assigned');
        $this->getJson('/search?q=Old')->assertJsonCount(0, 'data');
        $this->getJson('/search?q=Old&archived=1')->assertJsonCount(1, 'data');
        $this->getJson("{$board}/archived-tasks")->assertJsonPath('data.0.name', 'Old idea');

        $this->postJson('/task-archive', ['tasks' => [$task->uuid], 'archived' => false])->assertOk();
        $this->getJson("{$board}/boardLists")->assertJsonCount(1, '0.tasks');

        $this->postJson("{$board}/archive", ['archived' => true])->assertOk();
        $this->getJson("/boards/{$this->workspace->uuid}")->assertJsonCount(0, 'data');
        $this->getJson("/boards/{$this->workspace->uuid}?archived=1")->assertJsonCount(1, 'data');
        $this->getJson('/my-work')->assertJsonCount(0, 'assigned');
        $this->assertNotSoftDeleted($task);
        $this->assertNotSoftDeleted($this->board);
    }

    public function test_people_are_told_about_assignments_and_comments_but_not_their_own(): void
    {
        $this->withoutDefer();
        Notification::fake();
        $task = $this->task('Review copy', ['assigned_to' => $this->member->id]);
        Notification::assertSentTo($this->member, TaskNotification::class, fn ($sent) => $sent->kind === 'assigned');
        Notification::assertNotSentTo($this->user, TaskNotification::class);

        Passport::actingAs($this->member);
        $this->postJson("/tasks/{$task->uuid}/comments", ['comment' => 'Looks good'])->assertCreated();
        Notification::assertSentTo($this->user, TaskNotification::class, fn ($sent) => $sent->kind === 'comment');
    }

    public function test_notifications_can_be_listed_and_read(): void
    {
        $this->withoutDefer();
        $this->task('Review copy', ['assigned_to' => $this->member->id]);
        Passport::actingAs($this->member);

        $this->getJson('/notifications')->assertOk()->assertJsonPath('unread_count', 1)->assertJsonPath('data.0.kind', 'assigned');
        $this->postJson('/notifications/read')->assertOk();
        $this->getJson('/notifications')->assertJsonPath('unread_count', 0);
    }

    public function test_outsiders_cannot_reach_another_workspace(): void
    {
        $task = $this->task('Private plan', ['due_date' => '2030-01-01']);
        Passport::actingAs(User::factory()->create());

        $this->getJson('/search?q=Private&archived=1')->assertJsonCount(0, 'data');
        $this->getJson('/calendar?from=2030-01-01&to=2030-01-31')->assertJsonCount(0);
        $this->getJson("/tasks/{$task->uuid}/activity")->assertNotFound();
        $this->postJson("/tasks/{$task->uuid}/checklist", ['text' => 'x'])->assertNotFound();
        $this->postJson('/task-archive', ['tasks' => [$task->uuid], 'archived' => true])->assertNotFound();
        $this->getJson("/workspaces/{$this->workspace->uuid}/labels")->assertNotFound();
        $this->postJson("/boards/{$this->workspace->uuid}/{$this->board->uuid}/archive", ['archived' => true])->assertNotFound();
        $this->assertNull($task->refresh()->archived_at);
    }
}
