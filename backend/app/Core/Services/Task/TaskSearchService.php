<?php

namespace App\Core\Services\Task;

use App\Models\Task;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Search across every workspace the user can open.
 */
class TaskSearchService
{
    public const PER_PAGE = 30;

    /**
     * @param array{q?: ?string, workspace?: ?string, label?: ?string, assignee?: ?string, due?: ?string, state?: ?string, archived?: bool, page?: int} $filters
     * @return LengthAwarePaginator<int, Task>
     */
    public function search(User $user, array $filters): LengthAwarePaginator
    {
        $term = trim((string) ($filters['q'] ?? ''));
        $like = '%' . addcslashes($term, '%_\\') . '%';
        $today = today($user->timezone ?: config('app.timezone'))->toDateString();

        return Task::query()
            ->accessibleTo($user)
            ->when(empty($filters['archived']), fn (Builder $tasks) => $tasks->active())
            ->when($term !== '', fn (Builder $tasks) => $tasks->where(function (Builder $match) use ($term, $like) {
                $match->where('tasks.name', 'like', $like)
                    ->orWhere('tasks.description', 'like', $like)
                    ->orWhereHas('comments', fn (Builder $comments) => $comments->where('comment', 'like', $like))
                    ->orWhereHas('checklistItems', fn (Builder $items) => $items->where('text', 'like', $like));

                if (preg_match('/^([A-Za-z0-9]{1,10})-(\d{1,18})$/', $term, $reference)) {
                    $match->orWhere(fn (Builder $exact) => $exact->whereKey($reference[2])->whereHas(
                        'boardList.board.workspace',
                        fn (Builder $workspaces) => $workspaces->where('task_prefix', strtoupper($reference[1])),
                    ));
                }
            }))
            ->when($filters['workspace'] ?? null, fn (Builder $tasks, string $uuid) => $tasks->whereHas(
                'boardList.board.workspace',
                fn (Builder $workspaces) => $workspaces->where('uuid', $uuid),
            ))
            ->when($filters['label'] ?? null, fn (Builder $tasks, string $name) => $tasks->whereHas(
                'labels',
                fn (Builder $labels) => $labels->where('labels.name', $name),
            ))
            ->when(($filters['assignee'] ?? null) === 'me', fn (Builder $tasks) => $tasks->where('assigned_to', $user->id))
            ->when(($filters['state'] ?? null) === 'open', fn (Builder $tasks) => $tasks->notDone($user))
            ->when(($filters['state'] ?? null) === 'done', fn (Builder $tasks) => $tasks->done($user))
            ->when(($filters['due'] ?? null) === 'overdue', fn (Builder $tasks) => $tasks->where('due_date', '<', $today)->notDone($user))
            ->forListing($user)
            ->latest('updated_at')
            ->latest('id')
            ->paginate(self::PER_PAGE, page: (int) ($filters['page'] ?? 1));
    }
}
