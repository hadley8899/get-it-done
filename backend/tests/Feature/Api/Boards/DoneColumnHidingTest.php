<?php

namespace Tests\Feature\Api\Boards;

use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Carbon;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class DoneColumnHidingTest extends ApiTestCase
{
    /**
     * @return array{User, Workspace, Board, BoardList, BoardList}
     */
    private function boardWithTodoAndDone(array $preferences = []): array
    {
        $user = User::factory()->create(['preferences' => $preferences ?: null]);
        Passport::actingAs($user);

        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $board = Board::factory()->create(['workspace_id' => $workspace->id, 'user_id' => $user->id]);
        $todo = BoardList::factory()->create(['board_id' => $board->id, 'name' => 'To do', 'position' => 1]);
        $done = BoardList::factory()->create(['board_id' => $board->id, 'name' => 'Done', 'position' => 2]);

        return [$user, $workspace, $board, $todo, $done];
    }

    private function taskIn(BoardList $list, User $user, string $name, Carbon $enteredAt): Task
    {
        $task = Task::factory()->create(['board_list_id' => $list->id, 'user_id' => $user->id, 'name' => $name]);
        $task->forceFill(['list_entered_at' => $enteredAt])->saveQuietly();

        return $task;
    }

    public function test_board_hides_tasks_that_finished_before_the_cutoff(): void
    {
        [$user, $workspace, $board, $todo, $done] = $this->boardWithTodoAndDone();

        $this->taskIn($todo, $user, 'Old todo', now()->subDays(60));
        $this->taskIn($done, $user, 'Recently done', now()->subDays(3));
        $this->taskIn($done, $user, 'Done long ago', now()->subDays(20));
        $this->taskIn($done, $user, 'Done ages ago', now()->subDays(200));

        $lists = $this->getJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists")->assertOk()->json();

        $this->assertFalse($lists[0]['is_done']);
        $this->assertSame(0, $lists[0]['hidden_tasks_count']);
        $this->assertSame(['Old todo'], array_column($lists[0]['tasks'], 'name'));

        $this->assertTrue($lists[1]['is_done']);
        $this->assertSame(2, $lists[1]['hidden_tasks_count']);
        $this->assertSame(['Recently done'], array_column($lists[1]['tasks'], 'name'));
    }

    public function test_hiding_can_be_turned_off_and_follows_the_users_done_words(): void
    {
        [$user, $workspace, $board, , $done] = $this->boardWithTodoAndDone(['hide_done_after_days' => 0]);
        $this->taskIn($done, $user, 'Done ages ago', now()->subDays(200));

        $this->getJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists")
            ->assertOk()
            ->assertJsonPath('1.hidden_tasks_count', 0)
            ->assertJsonCount(1, '1.tasks');

        $user->forceFill(['preferences' => ['done_words' => ['shipped'], 'hide_done_after_days' => 7]])->save();

        $this->getJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists")
            ->assertOk()
            ->assertJsonPath('1.is_done', false)
            ->assertJsonCount(1, '1.tasks');
    }

    public function test_moving_a_task_into_a_column_stamps_when_it_arrived(): void
    {
        [$user, $workspace, $board, $todo, $done] = $this->boardWithTodoAndDone();
        $task = $this->taskIn($todo, $user, 'Ship it', now()->subDays(40));

        $this->postJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists/move-task", [
            'fromListUuId' => $todo->uuid,
            'toListUuId' => $done->uuid,
            'fromListUuIds' => [],
            'toListUuIds' => [$task->uuid],
        ])->assertOk();

        $this->assertTrue($task->fresh()->list_entered_at->greaterThan(now()->subMinute()));

        $task->update(['name' => 'Ship it now']);
        $this->assertTrue($task->fresh()->list_entered_at->greaterThan(now()->subMinute()));
    }

    public function test_completed_tasks_lists_every_task_newest_first_with_search(): void
    {
        [$user, $workspace, $board, , $done] = $this->boardWithTodoAndDone();
        $this->taskIn($done, $user, 'Release notes', now()->subDays(3));
        $this->taskIn($done, $user, 'Fix login bug', now()->subDays(20));
        $old = $this->taskIn($done, $user, 'Old migration', now()->subDays(200));
        $old->update(['priority' => 'urgent']);

        $url = "/boards/{$workspace->uuid}/{$board->uuid}/boardLists/{$done->uuid}/completed-tasks";

        $this->getJson($url)
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.name', 'Release notes')
            ->assertJsonPath('data.2.name', 'Old migration');

        $this->getJson($url.'?search=login')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.name', 'Fix login bug');
        $this->getJson($url.'?search=TASK-'.$old->id)->assertOk()->assertJsonPath('data.0.uuid', $old->uuid);
        $this->getJson($url.'?priority=urgent')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.priority', 'urgent');
        $this->getJson($url.'?priority=invalid')->assertUnprocessable()->assertJsonValidationErrors('priority');
    }

    public function test_completed_tasks_require_workspace_access(): void
    {
        [, $workspace, $board, , $done] = $this->boardWithTodoAndDone();

        Passport::actingAs(User::factory()->create());

        $this->getJson("/boards/{$workspace->uuid}/{$board->uuid}/boardLists/{$done->uuid}/completed-tasks")
            ->assertNotFound();
    }

    public function test_hide_after_preference_only_accepts_known_values(): void
    {
        $this->boardWithTodoAndDone();

        $this->postJson('/user/preferences', ['hide_done_after_days' => 5])->assertStatus(422);
        $this->postJson('/user/preferences', ['hide_done_after_days' => 30])
            ->assertOk()
            ->assertJsonPath('data.preferences.hide_done_after_days', 30);
    }
}
