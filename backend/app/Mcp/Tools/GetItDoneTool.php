<?php

namespace App\Mcp\Tools;

use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Models\Board;
use App\Models\Label;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Validation\ValidationException;
use Laravel\Mcp\Request;
use Laravel\Mcp\Server\Tool;

/**
 * Every lookup by id goes through here, so a tool cannot reach a workspace the user does not belong to.
 * A missing record and a forbidden one give the same message.
 */
abstract class GetItDoneTool extends Tool
{
    protected function workspace(Request $request, string $uuid): Workspace
    {
        return $this->allow($request, Workspace::query()->where('uuid', $uuid)->first(), 'workspace');
    }

    protected function board(Request $request, string $uuid): Board
    {
        $board = Board::query()->where('uuid', $uuid)->first();
        $this->allow($request, $board?->workspace, 'board');

        return $board;
    }

    /**
     * @param string $id Task reference such as ACME-42, or its uuid
     */
    protected function task(Request $request, string $id): Task
    {
        $task = (new Task)->resolveRouteBindingQuery(Task::query(), $id, 'uuid')->first();
        $this->allow($request, $task?->boardList?->board?->workspace, 'task');

        return $task;
    }

    /**
     * Turns "me", a member uuid, or "" (nobody) into the value the task services expect.
     */
    protected function assignee(?string $value, Workspace $workspace): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        if (strtolower($value) === 'me') {
            return 'current user';
        }

        $user = User::query()->where('uuid', $value)->first();

        if ($user === null || ! WorkspacePermissionService::userHasAccessToWorkspace($user, $workspace)) {
            $this->fail('assignee', 'No workspace member has that id. Use list-members.');
        }

        return $value;
    }

    /**
     * @param list<string> $names
     * @return list<int> ids of the workspace's labels with those names
     */
    protected function labelIds(array $names, Workspace $workspace): array
    {
        $labels = Label::query()->where('workspace_id', $workspace->id)->whereIn('name', $names)->get();

        if ($labels->count() !== count(array_unique(array_map('mb_strtolower', $names)))) {
            $this->fail('labels', 'Unknown label. Use list-labels for the names in this workspace.');
        }

        return $labels->pluck('id')->all();
    }

    protected function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function summary(Task $task): array
    {
        return [
            'reference' => $task->reference(),
            'uuid' => $task->uuid,
            'name' => $task->name,
            'points' => $task->points,
            'priority' => $task->priority,
            'due_date' => $task->due_date?->format('Y-m-d'),
            'repeats' => $task->recurrence,
            'labels' => $task->labels->pluck('name'),
            ...($task->archived_at ? ['archived' => true] : []),
            'assignee' => $task->assignedTo?->name,
            'updated_at' => $task->updated_at?->toIso8601String(),
        ];
    }

    private function allow(Request $request, ?Workspace $workspace, string $what): Workspace
    {
        if ($workspace === null || ! WorkspacePermissionService::userHasAccessToWorkspace($request->user(), $workspace)) {
            $this->fail($what, "That {$what} was not found.");
        }

        return $workspace;
    }
}
