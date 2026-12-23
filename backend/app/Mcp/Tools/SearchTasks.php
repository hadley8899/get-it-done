<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\TaskSearchService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Search tasks in all your workspaces by text (name, description, comments, checklist) or reference. 30 per page. Archived tasks are left out unless asked for.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class SearchTasks extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'query' => ['nullable', 'string', 'max:255'],
            'workspace' => ['nullable', 'uuid'],
            'label' => ['nullable', 'string', 'max:40'],
            'state' => ['nullable', Rule::in(['open', 'done'])],
            'archived' => ['nullable', 'boolean'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        if (isset($data['workspace'])) {
            $this->workspace($request, $data['workspace']);
        }

        $tasks = (new TaskSearchService())->search($request->user(), [...$data, 'q' => $data['query'] ?? null]);

        return Response::json([
            'total' => $tasks->total(),
            'page' => $tasks->currentPage(),
            'has_more' => $tasks->hasMorePages(),
            'tasks' => collect($tasks->items())->map(fn ($task) => [
                ...$this->summary($task),
                'list' => $task->boardList->name,
                'board' => $task->boardList->board->name,
            ]),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'query' => $schema->string()->description('Text or a reference such as ACME-42'),
            'workspace' => $schema->string()->description('Workspace uuid. Leave out for all.'),
            'label' => $schema->string()->description('Label name'),
            'state' => $schema->string()->enum(['open', 'done']),
            'archived' => $schema->boolean()->description('Include archived tasks'),
            'page' => $schema->integer(),
        ];
    }
}
