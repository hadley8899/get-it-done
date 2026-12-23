<?php

namespace App\Mcp\Tools;

use App\Core\Services\Task\TaskUpdateService;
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

#[Description('Change a task name, description, points, priority or assignee. Only the fields you send change. Use move-task to change its list.')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsIdempotent(true)]
#[IsOpenWorld(false)]
class UpdateTask extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:64'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'points' => ['sometimes', 'nullable', 'integer', Rule::in(Task::POINT_VALUES)],
            'priority' => ['sometimes', 'required', 'string', Rule::in(Task::PRIORITIES)],
            'assignee' => ['sometimes', 'nullable', 'string', 'max:36'],
        ]);
        $task = $this->task($request, $data['task']);
        $workspace = $task->boardList->board->workspace;

        $changes = array_intersect_key($data, array_flip(['name', 'description', 'points', 'priority']));

        if (array_key_exists('assignee', $data)) {
            $changes['assigned_to'] = $this->assignee($data['assignee'], $workspace);
        }

        (new TaskUpdateService())->updateTask(
            ['name' => $task->name, 'board_list' => $task->boardList->uuid, ...$changes],
            $workspace,
            $task,
        );

        return Response::json($this->summary($task->fresh()));
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'task' => $schema->string()->description('Task reference such as ACME-42, or uuid')->required(),
            'name' => $schema->string(),
            'description' => $schema->string()->description('Markdown. Replaces the whole description.'),
            'points' => $schema->integer()->enum(Task::POINT_VALUES),
            'priority' => $schema->string()->enum(Task::PRIORITIES),
            'assignee' => $schema->string()->description('"me", a member uuid, or "" to unassign'),
        ];
    }
}
