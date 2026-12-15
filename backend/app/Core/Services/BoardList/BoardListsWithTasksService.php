<?php

namespace App\Core\Services\BoardList;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Core\Support\UserPreferences;
use App\Exceptions\WorkspaceException;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Collection;

class BoardListsWithTasksService
{
    /**
     * Lists with their tasks. In the user's finished columns, tasks that arrived before their
     * hide-after cutoff are left out; each list carries `is_done` and `hidden_tasks_count`.
     *
     * @param Workspace $workspace
     * @param Board $board
     * @return Collection
     * @throws WorkspaceException
     */
    public function boardListsWithTasks(Workspace $workspace, Board $board): Collection
    {
        $user = AuthHelper::getLoggedInUser();

        // Ensure the user has access to this workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace($user, $workspace)) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        $lists = BoardList::query()
            ->where('board_id', '=', $board->id)
            ->orderBy('position')
            ->get();

        $doneListIds = $lists
            ->filter(fn (BoardList $list) => UserPreferences::isDoneListName($user, $list->name))
            ->pluck('id')
            ->all();
        $hideBefore = UserPreferences::hideDoneBefore($user);

        $lists->load(['tasks' => function ($query) use ($doneListIds, $hideBefore) {
            $query->with(['boardList.board.workspace', 'user', 'assignedTo'])
                ->withCount(['comments', 'attachments'])
                ->orderBy('position', 'asc');

            if ($hideBefore !== null && $doneListIds !== []) {
                $query->where(fn ($visible) => $visible
                    ->whereNotIn('board_list_id', $doneListIds)
                    ->orWhereNull('list_entered_at')
                    ->orWhere('list_entered_at', '>=', $hideBefore));
            }
        }]);

        $hiddenCounts = $hideBefore === null || $doneListIds === []
            ? collect()
            : Task::query()
                ->whereIn('board_list_id', $doneListIds)
                ->where('list_entered_at', '<', $hideBefore)
                ->selectRaw('board_list_id, COUNT(*) as aggregate')
                ->groupBy('board_list_id')
                ->pluck('aggregate', 'board_list_id');

        foreach ($lists as $list) {
            $list->setAttribute('is_done', in_array($list->id, $doneListIds, true));
            $list->setAttribute('hidden_tasks_count', (int) ($hiddenCounts[$list->id] ?? 0));
        }

        return $lists;
    }
}
