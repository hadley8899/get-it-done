<?php

namespace App\Core\Services\BoardList;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Exceptions\WorkspaceException;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class BoardListCompletedTasksService
{
    public const PER_PAGE = 50;

    /**
     * Every task in a column, most recently arrived first, so finished work the board hides
     * can still be browsed. Matches the search against the task name or its reference number.
     *
     * @throws WorkspaceException
     */
    public function completedTasks(Workspace $workspace, Board $board, BoardList $boardList, ?string $search, ?string $priority = null): LengthAwarePaginator
    {
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        if ($board->workspace_id !== $workspace->id || $boardList->board_id !== $board->id) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        $search = trim((string) $search);

        return Task::query()
            ->where('board_list_id', $boardList->id)
            ->when($priority !== null, fn ($query) => $query->where('priority', $priority))
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($matches) use ($search) {
                    $matches->where('name', 'like', '%'.addcslashes($search, '%_\\').'%');

                    if (preg_match('/(\d+)\s*$/', $search, $number)) {
                        $matches->orWhere('id', (int) $number[1]);
                    }
                });
            })
            ->with(['boardList.board.workspace', 'user', 'assignedTo'])
            ->withCount(['comments', 'attachments'])
            ->orderByDesc('list_entered_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }
}
