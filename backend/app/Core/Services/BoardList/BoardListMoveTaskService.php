<?php

namespace App\Core\Services\BoardList;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Exceptions\WorkspaceException;
use App\Models\Board;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class BoardListMoveTaskService
{
    /**
     * @param Workspace $workspace
     * @param Board $board
     * @param Request $request
     * @throws WorkspaceException
     * @throws Throwable
     */
    public function moveTask(Workspace $workspace, Board $board, Request $request): void
    {
        // Ensure the user has access to this workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        // Make sure the board belongs to the workspace
        if ($board->workspace_id !== $workspace->id) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        $data = $request->validate([
            'fromListUuId' => ['required', 'uuid'],
            'toListUuId' => ['required', 'uuid', 'different:fromListUuId'],
            'fromListUuIds' => ['present', 'array', 'list'],
            'fromListUuIds.*' => ['required', 'uuid', 'distinct'],
            'toListUuIds' => ['present', 'array', 'list'],
            'toListUuIds.*' => ['required', 'uuid', 'distinct'],
        ]);

        DB::transaction(function () use ($board, $data) {
            $fromList = $board->boardLists()->where('uuid', $data['fromListUuId'])->firstOrFail();
            $toList = $board->boardLists()->where('uuid', $data['toListUuId'])->firstOrFail();
            $taskUuids = array_merge($data['fromListUuIds'], $data['toListUuIds']);
            $tasks = Task::query()
                ->whereIn('board_list_id', [$fromList->id, $toList->id])
                ->whereIn('uuid', $taskUuids)
                ->lockForUpdate()
                ->get()
                ->keyBy('uuid');
            abort_unless($tasks->count() === count($taskUuids), 404);

            foreach ([$fromList->id => $data['fromListUuIds'], $toList->id => $data['toListUuIds']] as $listId => $uuids) {
                foreach ($uuids as $index => $uuid) {
                    $task = $tasks[$uuid];
                    $task->board_list_id = $listId;
                    $task->position = $index + 1;
                    $task->saveOrFail();
                }
            }
        });
    }
}
