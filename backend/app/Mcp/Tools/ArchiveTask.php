<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Archive a task, which hides it without deleting it, or restore it.')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsIdempotent(true)]
#[IsOpenWorld(false)]
class ArchiveTask extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['task' => ['required', 'string', 'max:64'], 'archived' => ['required', 'boolean']]);
        $task = $this->task($request, $data['task']);

        if ($data['archived'] !== ($task->archived_at !== null)) {
            $task->archived_at = $data['archived'] ? now() : null;
            $task->save();
        }

        return Response::json($this->summary($task));
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'archived' => $schema->boolean()->description('false restores it')->required(),
        ];
    }
}
