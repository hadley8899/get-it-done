<?php

namespace App\Core\Services\Task;

use App\Core\Support\UserPreferences;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\TaskLink;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Links between two tasks of the same workspace.
 */
class TaskLinks
{
    public const TYPES = ['blocked_by', 'blocks', 'related'];

    /**
     * Both directions, described from this task's point of view.
     *
     * @return list<array<string, mixed>>
     */
    public static function for(Task $task, User $user): array
    {
        return TaskLink::query()
            ->where('task_id', $task->id)
            ->orWhere('linked_task_id', $task->id)
            ->with(['task.boardList.board.workspace', 'linkedTask.boardList.board.workspace'])
            ->orderBy('id')
            ->get()
            ->map(function (TaskLink $link) use ($task, $user) {
                $forward = $link->task_id === $task->id;
                $other = $forward ? $link->linkedTask : $link->task;

                if ($other?->boardList?->board === null) {
                    return null;
                }

                return [
                    'uuid' => $link->uuid,
                    'type' => $link->type === TaskLink::RELATED ? 'related' : ($forward ? 'blocked_by' : 'blocks'),
                    'task' => [
                        'uuid' => $other->uuid,
                        'reference' => $other->reference(),
                        'name' => $other->name,
                        'list_name' => $other->boardList->name,
                        'is_done' => UserPreferences::isDoneListName($user, $other->boardList->name),
                    ],
                ];
            })
            ->filter()
            ->values()
            ->all();
    }

    public static function add(Task $task, string $reference, string $type): TaskLink
    {
        $other = (new Task())->resolveRouteBindingQuery(Task::query(), trim($reference), 'uuid')->first();
        $workspaceId = $task->boardList->board->workspace_id;

        if ($other === null || $other->boardList?->board?->workspace_id !== $workspaceId) {
            self::fail('No task with that reference in this workspace.');
        }

        if ($other->id === $task->id) {
            self::fail('A task cannot be linked to itself.');
        }

        $exists = TaskLink::query()
            ->where(fn ($query) => $query->where('task_id', $task->id)->where('linked_task_id', $other->id))
            ->orWhere(fn ($query) => $query->where('task_id', $other->id)->where('linked_task_id', $task->id))
            ->exists();

        if ($exists) {
            self::fail('These tasks are already linked. Remove that link first.');
        }

        [$from, $to] = $type === 'blocks' ? [$other, $task] : [$task, $other];
        $link = TaskLink::query()->create([
            'task_id' => $from->id,
            'linked_task_id' => $to->id,
            'type' => $type === 'related' ? TaskLink::RELATED : TaskLink::BLOCKED_BY,
        ]);
        TaskActivity::record($task, 'linked', ['type' => $type, 'to' => $other->reference()]);

        return $link;
    }

    private static function fail(string $message): never
    {
        throw ValidationException::withMessages(['reference' => $message]);
    }
}
