<?php

namespace App\Core\Services\Task;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Http\Requests\Tasks\UpdateTaskRequest;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Validation\ValidationException;

class TaskUpdateService
{
    /**
     * @param UpdateTaskRequest $request
     * @param Workspace $workspace
     * @param Task $task
     * @return Task
     * @throws ValidationException
     */
    public function updateTask(UpdateTaskRequest $request, Workspace $workspace, Task $task): Task
    {
        $validated = $request->validated();

        $boardListUuId = $validated['board_list'];

        $boardList = $task->boardList->board->boardLists()->where('uuid', $boardListUuId)->firstOrFail();

        unset($validated['board_list']);
        $validated['board_list_id'] = $boardList->id;

        if (array_key_exists('assigned_to', $validated)) {
            $validated['assigned_to'] = $this->resolveAssignee($validated['assigned_to'], $workspace);
        }

        $task->update($validated);
        return $task;
    }

    private function resolveAssignee(?string $selection, Workspace $workspace): ?int
    {
        if ($selection === null || $selection === '') {
            return null;
        }

        if (strtolower($selection) === 'current user') {
            return AuthHelper::getLoggedInUserId();
        }

        $user = User::query()->where('uuid', $selection)->first();
        if (!$user || !WorkspacePermissionService::userHasAccessToWorkspace($user, $workspace)) {
            throw ValidationException::withMessages([
                'assigned_to' => 'That person is no longer available in this workspace. Choose another assignee or select Unassigned.',
            ]);
        }

        return $user->id;
    }
}
