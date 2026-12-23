<?php

namespace App\Core\Services\Task;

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
     * Unfinished tasks assigned to the user, limited to workspaces they can still access,
     * most recently updated first.
     *
     * @return Collection<int, Task>
     */
    public function assignedTo(User $user): Collection
    {
        return $this->assignedQuery($user)
            ->notDone($user)
            ->latest('updated_at')
            ->limit(self::ASSIGNED_LIMIT)
            ->get();
    }

    /**
     * The same tasks a page at a time, optionally for one workspace.
     *
     * @return LengthAwarePaginator<int, Task>
     */
    public function assignedPage(User $user, ?Workspace $workspace, int $page, int $perPage, bool $byDueDate = false, bool $overdueOnly = false): LengthAwarePaginator
    {
        return $this->assignedQuery($user)
            ->notDone($user)
            ->when($workspace, fn (Builder $tasks) => $tasks->whereHas(
                'boardList.board',
                fn (Builder $boards) => $boards->where('workspace_id', $workspace->id),
            ))
            ->when($overdueOnly, fn (Builder $tasks) => $tasks->where('due_date', '<', today($user->timezone ?: config('app.timezone'))->toDateString()))
            ->when($byDueDate, fn (Builder $tasks) => $tasks->orderByRaw('due_date IS NULL')->orderBy('due_date'))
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
            ->done($user)
            ->latest('updated_at')
            ->limit(self::DONE_LIMIT)
            ->get();
    }

    public function doneCount(User $user): int
    {
        return $this->assignedQuery($user)
            ->done($user)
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
     * @return Builder<Task>
     */
    private function accessibleTasks(User $user): Builder
    {
        return Task::query()->accessibleTo($user)->active()->forListing($user);
    }
}
