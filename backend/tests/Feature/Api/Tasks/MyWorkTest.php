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
