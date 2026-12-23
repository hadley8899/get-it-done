<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\MyWorkService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Unfinished tasks assigned to you across all workspaces.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class MyWork extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        return Response::json((new MyWorkService())->assignedTo($request->user())->map(fn ($task) => [
            ...$this->summary($task),
            'list' => $task->boardList->name,
            'board' => $task->boardList->board->name,
            'board_uuid' => $task->boardList->board->uuid,
        ])->values());
    }
}
