<?php

namespace App\Core\Services\BoardList;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Exceptions\WorkspaceException;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Throwable;

class BoardListReorderTasksService
{
    /**
     * @throws Throwable
     * @throws WorkspaceException
     */
    public function reorderTasks(Workspace $workspace, Board $board, BoardList $boardList, Request $request): JsonResponse
    {
        // Ensure the user has access to this workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        // Make sure the board belongs to the workspace
        if ($board->workspace_id !== $workspace->id) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        // Make sure the board list belongs to the board
        if ($boardList->board_id !== $board->id) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        $taskUuids = $request->validate([
            'uuids' => ['present', 'array', 'list'],
            'uuids.*' => ['required', 'uuid', 'distinct'],
        ])['uuids'];

        DB::transaction(function () use ($boardList, $taskUuids) {
            $tasks = $boardList->tasks()->whereIn('uuid', $taskUuids)->lockForUpdate()->get()->keyBy('uuid');
            abort_unless($tasks->count() === count($taskUuids), 404);

            foreach ($taskUuids as $index => $uuid) {
                $tasks[$uuid]->position = $index + 1;
                $tasks[$uuid]->timestamps = false;
                $tasks[$uuid]->saveOrFail();
            }
        });

        return response()->json(['success' => true], Response::HTTP_OK);
    }
}
