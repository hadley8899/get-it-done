<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\DB;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Move a task to the bottom of another list on the same board, for example to mark it done.')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsIdempotent(true)]
#[IsOpenWorld(false)]
class MoveTask extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:64'],
            'list' => ['required', 'uuid'],
        ]);
        $task = $this->task($request, $data['task']);
        $list = $task->boardList->board->boardLists()->where('uuid', $data['list'])->first()
            ?? $this->fail('list', 'That list is not on the same board.');

        if ($list->id !== $task->board_list_id) {
            DB::transaction(function () use ($task, $list) {
                $task->position = (int) $list->tasks()->lockForUpdate()->max('position') + 1;
                $task->board_list_id = $list->id;
                $task->saveOrFail();
            });
        }

        return Response::json(['reference' => $task->reference(), 'list' => $list->name]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'list' => $schema->string()->description('Target list uuid, from get-task or get-board')->required(),
        ];
    }
}
