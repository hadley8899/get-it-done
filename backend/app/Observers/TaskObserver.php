<?php

namespace App\Observers;

use App\Core\Services\Notification\TaskNotifier;
use App\Core\Services\Task\RecurringTaskService;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\User;

/**
 * History, assignment notices and recurrence, applied however a task is changed
 * (web, drag and drop, or a connected assistant).
 */
class TaskObserver
{
    public function created(Task $task): void
    {
        TaskActivity::record($task, 'created');

        if ($task->assigned_to !== null) {
            TaskNotifier::assigned($task);
        }
    }

    public function updated(Task $task): void
    {
        if ($task->wasChanged('board_list_id')) {
            TaskActivity::record($task, 'moved', [
                'from' => BoardList::withTrashed()->find($task->getOriginal('board_list_id'))?->name,
                'to' => BoardList::query()->find($task->board_list_id)?->name,
            ]);
        }

        if ($task->wasChanged('assigned_to')) {
            TaskActivity::record($task, 'assigned', ['to' => User::query()->find($task->assigned_to)?->name]);

            if ($task->assigned_to !== null) {
                TaskNotifier::assigned($task);
            }
        }

        foreach (['name', 'priority', 'points', 'recurrence'] as $field) {
            if ($task->wasChanged($field)) {
                TaskActivity::record($task, $field, ['to' => $task->{$field}]);
            }
        }

        if ($task->wasChanged('due_date')) {
            TaskActivity::record($task, 'due_date', ['to' => $task->due_date?->format('Y-m-d')]);
        }

        if ($task->wasChanged('description')) {
            TaskActivity::record($task, 'description');
        }

        if ($task->wasChanged('archived_at')) {
            TaskActivity::record($task, $task->archived_at === null ? 'restored' : 'archived');
        }

        if ($task->wasChanged('board_list_id') && $task->recurrence !== null) {
            (new RecurringTaskService())->repeatIfFinished($task);
        }
    }
}
