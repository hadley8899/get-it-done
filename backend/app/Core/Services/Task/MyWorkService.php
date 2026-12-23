<?php

namespace App\Core\Services\Task;

use App\Core\Support\UserPreferences;
use App\Core\Services\Workspace\WorkspaceListService;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class MyWorkService
{
    /**
     * Maximum number of tasks returned for each section of the dashboard.
     */
    private const ASSIGNED_LIMIT = 200;

    private const RECENT_LIMIT = 12;

    private const DONE_LIMIT = 20;

    /**
     * List names that mean the work is finished; matched as whole words, case-insensitively.
     */

    /**
     * Unfinished tasks assigned to the user, limited to workspaces they can still access,
     * most recently updated first.
     *
     * @return Collection<int, Task>
     */
    public function assignedTo(User $user): Collection
    {
        return $this->assignedQuery($user)
            ->whereDoesntHave('boardList', fn (Builder $lists) => $this->whereDoneList($lists, $user))
            ->latest('updated_at')
            ->limit(self::ASSIGNED_LIMIT)
            ->get();
    }

    /**
     * The same tasks a page at a time, optionally for one workspace.
     *
     * @return LengthAwarePaginator<int, Task>
     */
    public function assignedPage(User $user, ?Workspace $workspace, int $page, int $perPage): LengthAwarePaginator
    {
        return $this->assignedQuery($user)
            ->whereDoesntHave('boardList', fn (Builder $lists) => $this->whereDoneList($lists, $user))
            ->when($workspace, fn (Builder $tasks) => $tasks->whereHas(
                'boardList.board',
                fn (Builder $boards) => $boards->where('workspace_id', $workspace->id),
            ))
            ->latest('updated_at')
            // Many tasks share a timestamp; without a tie-break they could repeat across pages.
            ->latest('id')
            ->paginate($perPage, page: $page);
    }

    /**
     * The user's most recently finished tasks.
     *
     * @return Collection<int, Task>
     */
    public function recentlyDone(User $user): Collection
    {
        return $this->assignedQuery($user)
            ->whereHas('boardList', fn (Builder $lists) => $this->whereDoneList($lists, $user))
            ->latest('updated_at')
            ->limit(self::DONE_LIMIT)
            ->get();
    }

    public function doneCount(User $user): int
    {
        return $this->assignedQuery($user)
            ->whereHas('boardList', fn (Builder $lists) => $this->whereDoneList($lists, $user))
            ->count();
    }

    /**
     * The most recently updated tasks across all of the user's workspaces.
     *
     * @return Collection<int, Task>
     */
    public function recentlyUpdated(User $user): Collection
    {
        return $this->accessibleTasks($user)
            ->latest('updated_at')
            ->limit(self::RECENT_LIMIT)
            ->get();
    }

    /**
     * @return Builder<Task>
     */
    private function assignedQuery(User $user): Builder
    {
        return $this->accessibleTasks($user)->where('assigned_to', $user->id);
    }

    /**
     * Restricts a board list query to lists whose name contains one of the user's "finished" words.
     *
     * @param  Builder<\App\Models\BoardList>  $lists
     * @return Builder<\App\Models\BoardList>
     */
    private function whereDoneList(Builder $lists, User $user): Builder
    {
        return $lists->whereRaw('LOWER(board_lists.name) REGEXP ?', [UserPreferences::doneListPattern($user)]);
    }

    /**
     * @return Builder<Task>
     */
    private function accessibleTasks(User $user): Builder
    {
        $workspaceIds = WorkspaceListService::workspacesForUser($user->id)->pluck('id');

        return Task::query()
            ->whereHas('boardList.board', fn (Builder $boards) => $boards->whereIn('workspace_id', $workspaceIds))
            ->with(['boardList.board.workspace', 'assignedTo'])
            ->withCount(['comments', 'attachments']);
    }
}
