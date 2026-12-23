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

#[Description('Add a checklist item to a task, or tick or untick an existing one.')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsIdempotent(false)]
#[IsOpenWorld(false)]
class SetChecklistItem extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:64'],
            'item' => ['nullable', 'uuid'],
            'text' => ['nullable', 'string', 'max:255', 'required_without:item'],
            'done' => ['nullable', 'boolean'],
        ]);
        $task = $this->task($request, $data['task']);

        if (isset($data['item'])) {
            $item = $task->checklistItems()->where('uuid', $data['item'])->first()
                ?? $this->fail('item', 'That item is not on this task.');
            $item->update(array_filter(
                ['text' => $data['text'] ?? null, 'is_done' => $data['done'] ?? null],
                fn ($value) => $value !== null,
            ));
        } else {
            $item = $task->checklistItems()->create([
                'text' => $data['text'],
                'is_done' => $data['done'] ?? false,
                'position' => (int) $task->checklistItems()->max('position') + 1,
            ]);
        }

        $task->touch();

        return Response::json(['uuid' => $item->uuid, 'text' => $item->text, 'done' => (bool) $item->is_done]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'item' => $schema->string()->description('Item uuid from get-task. Leave out to add one.'),
            'text' => $schema->string(),
            'done' => $schema->boolean(),
        ];
    }
}
