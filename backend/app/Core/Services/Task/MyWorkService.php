<?php

namespace App\Core\Services\Task;

use App\Core\Services\Workspace\WorkspaceListService;
use App\Models\Task;
use App\Models\User;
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
    public const DONE_LIST_WORDS = ['done', 'complete', 'completed', 'closed', 'shipped', 'released', 'archive', 'archived'];

    /**
     * Unfinished tasks assigned to the user, limited to workspaces they can still access,
     * most recently updated first.
     *
     * @return Collection<int, Task>
     */
    public function assignedTo(User $user): Collection
    {
        return $this->assignedQuery($user)
            ->whereDoesntHave('boardList', fn (Builder $lists) => $this->whereDoneList($lists))
            ->latest('updated_at')
            ->limit(self::ASSIGNED_LIMIT)
            ->get();
    }

    /**
     * The user's most recently finished tasks.
     *
     * @return Collection<int, Task>
     */
    public function recentlyDone(User $user): Collection
    {
        return $this->assignedQuery($user)
            ->whereHas('boardList', fn (Builder $lists) => $this->whereDoneList($lists))
            ->latest('updated_at')
            ->limit(self::DONE_LIMIT)
            ->get();
    }

    public function doneCount(User $user): int
    {
        return $this->assignedQuery($user)
            ->whereHas('boardList', fn (Builder $lists) => $this->whereDoneList($lists))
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
     * Restricts a board list query to lists whose name contains a "finished" word.
     *
     * @param  Builder<\App\Models\BoardList>  $lists
     * @return Builder<\App\Models\BoardList>
     */
    private function whereDoneList(Builder $lists): Builder
    {
        $pattern = '(^|[^a-z])('.implode('|', self::DONE_LIST_WORDS).')([^a-z]|$)';

        return $lists->whereRaw('LOWER(board_lists.name) REGEXP ?', [$pattern]);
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
