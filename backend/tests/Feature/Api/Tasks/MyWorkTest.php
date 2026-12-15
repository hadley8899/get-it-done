<?php

namespace Tests\Feature\Api\Tasks;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class MyWorkTest extends ApiTestCase
{
    public function test_it_lists_tasks_assigned_to_the_user_with_board_context(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);
        $list = $this->listInWorkspace(Workspace::factory()->create(['user_id' => $user->id]), 'In progress');

        $mine = Task::factory()->create(['board_list_id' => $list->id, 'user_id' => $user->id, 'assigned_to' => $user->id]);
        Task::factory()->create(['board_list_id' => $list->id, 'user_id' => $user->id, 'assigned_to' => null]);

        $this->getJson('/my-work')
            ->assertOk()
            ->assertJsonCount(1, 'assigned')
            ->assertJsonPath('assigned.0.uuid', $mine->uuid)
            ->assertJsonPath('assigned.0.list_name', 'In progress')
            ->assertJsonPath('assigned.0.board.uuid', $list->board->uuid)
            ->assertJsonPath('assigned.0.workspace.uuid', $list->board->workspace->uuid)
            ->assertJsonPath('assigned.0.reference', $mine->reference())
            ->assertJsonCount(2, 'recent');
    }

    public function test_it_includes_workspaces_the_user_is_a_member_of(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create();
        $workspace->members()->create(['user_id' => $user->id]);
        $list = $this->listInWorkspace($workspace);

        $task = Task::factory()->create(['board_list_id' => $list->id, 'assigned_to' => $user->id]);

        $this->getJson('/my-work')->assertOk()->assertJsonPath('assigned.0.uuid', $task->uuid);
    }

    public function test_it_hides_tasks_from_workspaces_the_user_cannot_access_or_deleted_boards(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);

        $foreignList = $this->listInWorkspace(Workspace::factory()->create());
        Task::factory()->create(['board_list_id' => $foreignList->id, 'assigned_to' => $user->id]);

        $deletedBoardList = $this->listInWorkspace(Workspace::factory()->create(['user_id' => $user->id]));
        Task::factory()->create(['board_list_id' => $deletedBoardList->id, 'assigned_to' => $user->id]);
        $deletedBoardList->board->delete();

        $this->getJson('/my-work')
            ->assertOk()
            ->assertJsonCount(0, 'assigned')
            ->assertJsonCount(0, 'recent');
    }

    public function test_it_separates_finished_tasks_by_list_name(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $board = Board::factory()->create(['workspace_id' => $workspace->id, 'user_id' => $user->id]);
        $lists = collect(['In progress', 'Done', 'COMPLETED', 'Closed - won\'t fix', 'Undone ideas', 'Ready to ship'])
            ->mapWithKeys(fn (string $name) => [$name => BoardList::factory()->create(['board_id' => $board->id, 'name' => $name])]);

        foreach ($lists as $list) {
            Task::factory()->create(['board_list_id' => $list->id, 'assigned_to' => $user->id]);
        }

        $response = $this->getJson('/my-work')->assertOk()->assertJsonPath('done_count', 3);

        $this->assertEqualsCanonicalizing(
            ['In progress', 'Undone ideas', 'Ready to ship'],
            collect($response->json('assigned'))->pluck('list_name')->all(),
        );
        $this->assertEqualsCanonicalizing(
            ['Done', 'COMPLETED', 'Closed - won\'t fix'],
            collect($response->json('done'))->pluck('list_name')->all(),
        );
    }

    public function test_finished_tasks_do_not_crowd_open_tasks_out_of_the_assigned_limit(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $doneList = $this->listInWorkspace($workspace, 'Done');
        $openList = BoardList::factory()->create(['board_id' => $doneList->board_id, 'name' => 'To do']);

        $oldOpen = Task::factory()->create(['board_list_id' => $openList->id, 'assigned_to' => $user->id, 'updated_at' => now()->subYear()]);
        Task::factory()->count(210)->create(['board_list_id' => $doneList->id, 'assigned_to' => $user->id]);

        $this->getJson('/my-work')
            ->assertOk()
            ->assertJsonCount(1, 'assigned')
            ->assertJsonPath('assigned.0.uuid', $oldOpen->uuid)
            ->assertJsonCount(20, 'done')
            ->assertJsonPath('done_count', 210);
    }

    public function test_done_words_come_from_the_users_preferences(): void
    {
        $user = User::factory()->create(['preferences' => ['done_words' => ['ready for qa', 'live']]]);
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $qa = $this->listInWorkspace($workspace, 'Ready for QA');
        $shipped = $this->listInWorkspace($workspace, 'Shipped');
        $delivery = $this->listInWorkspace($workspace, 'Delivery');

        $inQa = Task::factory()->create(['board_list_id' => $qa->id, 'user_id' => $user->id, 'assigned_to' => $user->id]);
        Task::factory()->create(['board_list_id' => $shipped->id, 'user_id' => $user->id, 'assigned_to' => $user->id]);
        Task::factory()->create(['board_list_id' => $delivery->id, 'user_id' => $user->id, 'assigned_to' => $user->id]);

        $this->getJson('/my-work')
            ->assertOk()
            ->assertJsonCount(2, 'assigned')
            ->assertJsonPath('done_count', 1)
            ->assertJsonPath('done.0.uuid', $inQa->uuid);
    }

    public function test_it_requires_authentication(): void
    {
        $this->getJson('/my-work')->assertUnauthorized();
    }

    private function listInWorkspace(Workspace $workspace, string $name = 'To do'): BoardList
    {
        $board = Board::factory()->create(['workspace_id' => $workspace->id, 'user_id' => $workspace->user_id]);

        return BoardList::factory()->create(['board_id' => $board->id, 'name' => $name]);
    }
}
