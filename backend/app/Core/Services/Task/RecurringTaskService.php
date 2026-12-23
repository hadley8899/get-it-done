<?php

namespace App\Core\Services\Task;

use App\Core\Support\UserPreferences;
use App\Models\BoardList;
use App\Models\Task;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * When a repeating task reaches a finished column, the next one is created in the board's
 * first unfinished column. The finished task stops repeating, so moving it again creates nothing.
 */
class RecurringTaskService
{
    public function repeatIfFinished(Task $task): ?Task
    {
        $user = auth()->user() ?? $task->user;
        $list = BoardList::query()->find($task->board_list_id);

        if ($user === null || $list === null || ! UserPreferences::isDoneListName($user, $list->name)) {
            return null;
        }

        $start = BoardList::query()->where('board_id', $list->board_id)->orderBy('position')->get()
            ->first(fn (BoardList $candidate) => ! UserPreferences::isDoneListName($user, $candidate->name));

        if ($start === null) {
            return null;
        }

        return DB::transaction(function () use ($task, $start) {
            $next = $task->replicate(['uuid', 'archived_at', 'list_entered_at']);
            $next->board_list_id = $start->id;
            $next->position = (int) Task::query()->where('board_list_id', $start->id)->max('position') + 1;
            $next->due_date = $this->nextDate($task->recurrence, $task->due_date);
            $next->save();

            $next->labels()->sync($task->labels()->pluck('labels.id'));

            foreach ($task->checklistItems as $item) {
                $next->checklistItems()->create(['text' => $item->text, 'position' => $item->position]);
            }

            $task->recurrence = null;
            $task->saveQuietly();

            return $next;
        });
    }

    /**
     * Counts on from the due date (today when there is none) to the next date that is in the future.
     */
    private function nextDate(string $recurrence, ?Carbon $due): Carbon
    {
        $start = ($due ?? today())->copy()->startOfDay();
        $steps = 0;

        do {
            $steps++;
            // Stepping from the start keeps "31st of the month" from drifting after February.
            $next = match ($recurrence) {
                'daily' => $start->copy()->addDays($steps),
                'weekly' => $start->copy()->addWeeks($steps),
                'fortnightly' => $start->copy()->addWeeks($steps * 2),
                'monthly' => $start->copy()->addMonthsNoOverflow($steps),
                default => $start->copy()->addYearsNoOverflow($steps),
            };
        } while ($next->lte(today()) && $steps < 5000);

        return $next;
    }
}
