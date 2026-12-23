<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('List the boards in a workspace.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class ListBoards extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['workspace' => ['required', 'uuid']]);
        $workspace = $this->workspace($request, $data['workspace']);

        return Response::json($workspace->boards()->whereNull('archived_at')->withCount(['tasks' => fn ($tasks) => $tasks->whereNull('tasks.archived_at')])->orderBy('name')->get()->map(fn ($board) => [
            'uuid' => $board->uuid,
            'name' => $board->name,
            'description' => $board->description,
            'task_count' => $board->tasks_count,
        ]));
    }

    public function schema(JsonSchema $schema): array
    {
        return ['workspace' => $schema->string()->description('Workspace uuid')->required()];
    }
}
