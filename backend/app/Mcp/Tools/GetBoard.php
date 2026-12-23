<?php

namespace App\Mcp\Tools;

use App\Core\Services\BoardList\BoardListsWithTasksService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Get a board with its lists (columns) and tasks. Old finished tasks are left out and counted in hidden_tasks_count.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class GetBoard extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['board' => ['required', 'uuid']]);
        $board = $this->board($request, $data['board']);
        $lists = (new BoardListsWithTasksService())->boardListsWithTasks($board->workspace, $board);

        return Response::json([
            'uuid' => $board->uuid,
            'name' => $board->name,
            'workspace' => $board->workspace->uuid,
            'lists' => $lists->map(fn ($list) => [
                'uuid' => $list->uuid,
                'name' => $list->name,
                'is_done' => $list->is_done,
                'hidden_tasks_count' => $list->hidden_tasks_count,
                'tasks' => $list->tasks->map(fn ($task) => $this->summary($task))->values(),
            ])->values(),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['board' => $schema->string()->description('Board uuid')->required()];
    }
}
