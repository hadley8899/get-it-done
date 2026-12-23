<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\MyWorkService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Unfinished tasks assigned to you, most recently updated first, 30 per page. Optionally limited to one workspace.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class MyWork extends GetItDoneTool
{
    private const PER_PAGE = 30;

    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'workspace' => ['nullable', 'uuid'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $workspace = isset($data['workspace']) ? $this->workspace($request, $data['workspace']) : null;
        $tasks = (new MyWorkService())->assignedPage($request->user(), $workspace, (int) ($data['page'] ?? 1), self::PER_PAGE);

        return Response::json([
            'total' => $tasks->total(),
            'page' => $tasks->currentPage(),
            'has_more' => $tasks->hasMorePages(),
            'tasks' => collect($tasks->items())->map(fn ($task) => [
                ...$this->summary($task),
                'list' => $task->boardList->name,
                'board' => $task->boardList->board->name,
                'board_uuid' => $task->boardList->board->uuid,
            ]),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'workspace' => $schema->string()->description('Workspace uuid from list-workspaces. Leave out for all.'),
            'page' => $schema->integer()->description('Page number, starting at 1. Ask for the next while has_more is true.'),
        ];
    }
}
