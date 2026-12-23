<?php

namespace App\Http\Controllers;

use App\Http\Resources\Task\MyWorkTaskResource;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Archiving hides work without deleting it; everything here can be undone.
 */
class ArchiveController extends Controller
{
    public function board(Request $request, Workspace $workspace, Board $board): JsonResponse
    {
        $archived = $request->validate(['archived' => ['required', 'boolean']])['archived'];
        $board->archived_at = $archived ? now() : null;
        $board->save();

        return response()->json(['success' => true]);
    }

    public function column(Workspace $workspace, Board $board, BoardList $boardList): JsonResponse
    {
        $count = $this->archive(Task::query()->where('board_list_id', $boardList->id)->whereNull('archived_at')->get());

        return response()->json(['archived' => $count]);
    }

    public function boardTasks(Request $request, Workspace $workspace, Board $board): AnonymousResourceCollection
    {
        $tasks = Task::query()
            ->whereHas('boardList', fn ($lists) => $lists->where('board_id', $board->id))
            ->whereNotNull('archived_at')
            ->forListing($request->user())
            ->latest('archived_at')
            ->latest('id')
            ->paginate(50);

        return MyWorkTaskResource::collection($tasks);
    }

    public function bulk(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tasks' => ['required', 'array', 'max:200'],
            'tasks.*' => ['uuid', 'distinct'],
            'archived' => ['required', 'boolean'],
        ]);
        $tasks = Task::query()->accessibleTo($request->user())->whereIn('uuid', $data['tasks'])->get();
        abort_unless($tasks->count() === count($data['tasks']), 404);

        return response()->json(['archived' => $this->archive($tasks, $data['archived'])]);
    }

    private function archive($tasks, bool $archived = true): int
    {
        DB::transaction(function () use ($tasks, $archived) {
            foreach ($tasks as $task) {
                $task->archived_at = $archived ? now() : null;
                $task->save();
            }
        });

        return $tasks->count();
    }
}
