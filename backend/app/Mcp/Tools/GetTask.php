<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\TaskLinks;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Get one task with its description, checklist, links, comments and attachment names.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class GetTask extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['task' => ['required', 'string', 'max:64']]);
        $task = $this->task($request, $data['task']);
        $task->load(['comments.user', 'attachments', 'assignedTo']);
        $board = $task->boardList->board;

        return Response::json([
            ...$this->summary($task),
            'description' => $task->description,
            'list' => $task->boardList->name,
            'board' => $board->name,
            'board_uuid' => $board->uuid,
            'lists_on_board' => $board->boardLists()->orderBy('position')->get()
                ->map(fn ($list) => ['uuid' => $list->uuid, 'name' => $list->name]),
            'comments' => $task->comments->map(fn ($comment) => [
                'author' => $comment->user?->name,
                'comment' => $comment->comment,
                'created_at' => $comment->created_at?->toIso8601String(),
            ])->values(),
            'attachments' => $task->attachments->pluck('original_name'),
            'checklist' => $task->checklistItems->map(fn ($item) => ['uuid' => $item->uuid, 'text' => $item->text, 'done' => $item->is_done]),
            'links' => array_map(fn (array $link) => [
                'type' => $link['type'],
                'reference' => $link['task']['reference'],
                'name' => $link['task']['name'],
                'done' => $link['task']['is_done'],
            ], TaskLinks::for($task, $request->user())),
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required()];
    }
}
