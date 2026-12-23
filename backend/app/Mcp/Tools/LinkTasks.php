<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\TaskLinks;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Link two tasks in the same workspace: blocked_by, blocks or related.')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsIdempotent(false)]
#[IsOpenWorld(false)]
class LinkTasks extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:64'],
            'other' => ['required', 'string', 'max:64'],
            'type' => ['required', Rule::in(TaskLinks::TYPES)],
        ]);
        $task = $this->task($request, $data['task']);
        TaskLinks::add($task, $data['other'], $data['type']);

        return Response::text('Linked.');
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'other' => $schema->string()->description('The other task\'s reference or uuid')->required(),
            'type' => $schema->string()->enum(TaskLinks::TYPES)->description('How "task" relates to "other"')->required(),
        ];
    }
}
