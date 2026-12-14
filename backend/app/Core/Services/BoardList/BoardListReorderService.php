<?php

namespace App\Core\Services\BoardList;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Exceptions\WorkspaceException;
use App\Models\Board;
use App\Models\Workspace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class BoardListReorderService
{
    /**
     * @param Workspace $workspace
     * @param Board $board
     * @param Request $request
     * @return $this
     * @throws Throwable
     * @throws WorkspaceException
     */
    public function reorderBoardList(Workspace $workspace, Board $board, Request $request): self
    {
        // Ensure the user has access to this workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        // Ensure the board belongs to the workspace
        if ($board->workspace_id !== $workspace->id) {
            throw WorkspaceException::noAccessToWorkspace();
        }

        $listUuids = $request->validate([
            'boardLists' => ['present', 'array', 'list'],
            'boardLists.*' => ['required', 'uuid', 'distinct'],
        ])['boardLists'];

        DB::transaction(function () use ($board, $listUuids) {
            $lists = $board->boardLists()->whereIn('uuid', $listUuids)->lockForUpdate()->get()->keyBy('uuid');
            abort_unless($lists->count() === count($listUuids), 404);

            foreach ($listUuids as $index => $uuid) {
                $lists[$uuid]->position = $index + 1;
                $lists[$uuid]->saveOrFail();
            }
        });

        return $this;
    }
}
