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

    /**
     * Tasks assigned to the user, limited to workspaces they can still access, most recently updated first.
     *
     * @return Collection<int, Task>
     */
    public function assignedTo(User $user): Collection
    {
        return $this->accessibleTasks($user)
            ->where('assigned_to', $user->id)
            ->latest('updated_at')
            ->limit(self::ASSIGNED_LIMIT)
            ->get();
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
    private function accessibleTasks(User $user): Builder
    {
        $workspaceIds = WorkspaceListService::workspacesForUser($user->id)->pluck('id');

        return Task::query()
            ->whereHas('boardList.board', fn (Builder $boards) => $boards->whereIn('workspace_id', $workspaceIds))
            ->with(['boardList.board.workspace', 'assignedTo'])
            ->withCount(['comments', 'attachments']);
    }
}
