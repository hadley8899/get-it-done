<?php

namespace App\Mcp\Tools;

use App\Core\Services\Workspace\WorkspaceListService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('List the workspaces you belong to.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class ListWorkspaces extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        return Response::json(WorkspaceListService::workspacesForUser($request->user()->id)->map(fn ($workspace) => [
            'uuid' => $workspace->uuid,
            'name' => $workspace->name,
            'task_prefix' => $workspace->task_prefix,
        ])->values());
    }
}
