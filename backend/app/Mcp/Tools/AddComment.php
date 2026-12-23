<?php

namespace App\Mcp\Tools;

use App\Models\TaskComment;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Add a comment to a task, under your name.')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsIdempotent(false)]
#[IsOpenWorld(false)]
class AddComment extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:64'],
            'comment' => ['required', 'string'],
        ]);
        $task = $this->task($request, $data['task']);

        TaskComment::query()->create([
            'task_id' => $task->id,
            'user_id' => $request->user()->id,
            'comment' => $data['comment'],
        ]);

        return Response::text('Comment added to ' . $task->reference() . '.');
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'comment' => $schema->string()->description('Markdown')->required(),
        ];
    }
}
