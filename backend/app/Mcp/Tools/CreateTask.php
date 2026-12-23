<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\TaskAddService;
use App\Models\Task;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Create a task at the bottom of a board list.')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsIdempotent(false)]
#[IsOpenWorld(false)]
class CreateTask extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'board' => ['required', 'uuid'],
            'list' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'points' => ['nullable', 'integer', Rule::in(Task::POINT_VALUES)],
            'priority' => ['sometimes', 'required', 'string', Rule::in(Task::PRIORITIES)],
            'assignee' => ['nullable', 'string', 'max:36'],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
            'repeats' => ['nullable', 'string', Rule::in(Task::RECURRENCES)],
            'labels' => ['nullable', 'array', 'max:20'],
            'labels.*' => ['string', 'max:40'],
        ]);
        $board = $this->board($request, $data['board']);
        $list = $board->boardLists()->where('uuid', $data['list'])->first()
            ?? $this->fail('list', 'That list is not on this board.');

        $labels = $this->labelIds($data['labels'] ?? [], $board->workspace);

        $task = (new TaskAddService())->addNewTask([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'points' => $data['points'] ?? null,
            'priority' => $data['priority'] ?? Task::DEFAULT_PRIORITY,
            'assigned_to' => $this->assignee($data['assignee'] ?? null, $board->workspace),
            'due_date' => $data['due_date'] ?? null,
            'recurrence' => $data['repeats'] ?? null,
        ], $board->workspace, $list);
        $task->labels()->sync($labels);

        return Response::json($this->summary($task->fresh()));
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'board' => $schema->string()->description('Board uuid')->required(),
            'list' => $schema->string()->description('List uuid from get-board')->required(),
            'name' => $schema->string()->description('Task title')->required(),
            'description' => $schema->string()->description('Markdown'),
            'points' => $schema->integer()->enum(Task::POINT_VALUES),
            'priority' => $schema->string()->enum(Task::PRIORITIES),
            'assignee' => $schema->string()->description('"me" or a member uuid'),
            'due_date' => $schema->string()->description('YYYY-MM-DD'),
            'repeats' => $schema->string()->enum(Task::RECURRENCES)->description('Creates the next one when this is finished'),
            'labels' => $schema->array()->items($schema->string())->description('Label names from list-labels'),
        ];
    }
}
