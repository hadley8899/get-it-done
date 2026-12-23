<?php

namespace App\Http\Controllers;

use App\Core\Services\Task\TaskSearchService;
use App\Http\Resources\Task\MyWorkTaskResource;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class TaskSearchController extends Controller
{
    public function search(Request $request, TaskSearchService $search): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:255'],
            'workspace' => ['nullable', 'uuid'],
            'label' => ['nullable', 'string', 'max:40'],
            'assignee' => ['nullable', Rule::in(['me'])],
            'due' => ['nullable', Rule::in(['overdue'])],
            'state' => ['nullable', Rule::in(['open', 'done'])],
            'archived' => ['nullable', 'boolean'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        return MyWorkTaskResource::collection($search->search($request->user(), $filters));
    }

    /** Tasks with a due date inside a calendar view. */
    public function calendar(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from', 'before_or_equal:' . now()->addYears(50)->toDateString()],
            'mine' => ['nullable', 'boolean'],
        ]);
        $user = $request->user();
        $tasks = Task::query()
            ->accessibleTo($user)
            ->active()
            ->whereBetween('due_date', [$data['from'], $data['to']])
            ->when($request->boolean('mine'), fn ($query) => $query->where('assigned_to', $user->id))
            ->forListing($user)
            ->orderBy('due_date')
            ->orderBy('id')
            ->limit(500)
            ->get();

        return response()->json(MyWorkTaskResource::collection($tasks));
    }
}
