<?php

namespace App\Http\Controllers;

use App\Core\Services\Task\TaskLinks;
use App\Http\Resources\Task\ChecklistItemResource;
use App\Models\ChecklistItem;
use App\Models\Label;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\TaskLink;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Labels, checklist, links, history and archiving of one task. Workspace access is checked by middleware.
 */
class TaskExtrasController extends Controller
{
    public function setLabels(Request $request, Task $task): JsonResponse
    {
        $uuids = $request->validate(['labels' => ['present', 'array'], 'labels.*' => ['uuid', 'distinct']])['labels'];
        $labels = Label::query()
            ->where('workspace_id', $task->boardList->board->workspace_id)
            ->whereIn('uuid', $uuids)
            ->get();
        abort_unless($labels->count() === count($uuids), 422, 'One of those labels no longer exists.');

        $changes = $task->labels()->sync($labels->pluck('id'));

        if ($changes['attached'] !== [] || $changes['detached'] !== []) {
            TaskActivity::record($task, 'labels', ['to' => $labels->pluck('name')->implode(', ')]);
            $task->touch();
        }

        return response()->json(['success' => true]);
    }

    public function addChecklistItem(Request $request, Task $task): JsonResponse
    {
        $data = $request->validate(['text' => ['required', 'string', 'max:255']]);
        $item = $task->checklistItems()->create([
            'text' => $data['text'],
            'position' => (int) $task->checklistItems()->max('position') + 1,
        ]);
        TaskActivity::record($task, 'checklist_added', ['to' => $item->text]);
        $task->touch();

        return response()->json(new ChecklistItemResource($item->refresh()), 201);
    }

    public function updateChecklistItem(Request $request, Task $task, string $item): JsonResponse
    {
        $item = $this->item($task, $item);
        $item->update($request->validate([
            'text' => ['sometimes', 'required', 'string', 'max:255'],
            'is_done' => ['sometimes', 'required', 'boolean'],
        ]));

        if ($item->wasChanged('is_done')) {
            TaskActivity::record($task, $item->is_done ? 'checklist_done' : 'checklist_reopened', ['to' => $item->text]);
        }

        $task->touch();

        return response()->json(new ChecklistItemResource($item));
    }

    public function removeChecklistItem(Task $task, string $item): JsonResponse
    {
        $item = $this->item($task, $item);
        $item->delete();
        TaskActivity::record($task, 'checklist_removed', ['to' => $item->text]);
        $task->touch();

        return response()->json(null, 204);
    }

    public function addLink(Request $request, Task $task): JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'max:64'],
            'type' => ['required', Rule::in(TaskLinks::TYPES)],
        ]);
        TaskLinks::add($task, $data['reference'], $data['type']);

        return response()->json(['success' => true], 201);
    }

    public function removeLink(Task $task, string $link): JsonResponse
    {
        $link = TaskLink::query()
            ->where('uuid', $link)
            ->where(fn ($query) => $query->where('task_id', $task->id)->orWhere('linked_task_id', $task->id))
            ->firstOrFail();
        $link->delete();
        TaskActivity::record($task, 'unlinked');

        return response()->json(null, 204);
    }

    public function activity(Task $task): JsonResponse
    {
        $activity = $task->activities()->with('user')->limit(100)->get();

        return response()->json($activity->map(fn (TaskActivity $entry) => [
            'id' => $entry->id,
            'action' => $entry->action,
            'details' => $entry->details,
            'user' => $entry->user?->name,
            'created_at' => $entry->created_at,
        ]));
    }

    public function archive(Request $request, Task $task): JsonResponse
    {
        $archived = $request->validate(['archived' => ['required', 'boolean']])['archived'];
        $task->archived_at = $archived ? now() : null;
        $task->save();

        return response()->json(['success' => true]);
    }

    private function item(Task $task, string $uuid): ChecklistItem
    {
        return $task->checklistItems()->where('uuid', $uuid)->firstOrFail();
    }
}
