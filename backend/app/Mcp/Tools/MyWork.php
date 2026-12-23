<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\MyWorkService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Unfinished tasks assigned to you, 30 per page, most recently updated first or soonest due first. Optionally limited to one workspace or to overdue tasks.')]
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
            'sort' => ['nullable', 'in:updated,due'],
            'overdue' => ['nullable', 'boolean'],
        ]);
        $workspace = isset($data['workspace']) ? $this->workspace($request, $data['workspace']) : null;
        $tasks = (new MyWorkService())->assignedPage($request->user(), $workspace, (int) ($data['page'] ?? 1), self::PER_PAGE,
            ($data['sort'] ?? null) === 'due',
            (bool) ($data['overdue'] ?? false),
        );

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
            'sort' => $schema->string()->enum(['updated', 'due']),
            'overdue' => $schema->boolean()->description('Only tasks past their due date'),
            'page' => $schema->integer()->description('Page number, starting at 1. Ask for the next while has_more is true.'),
        ];
    }
}
