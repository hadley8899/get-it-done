<?php

namespace App\Http\Requests\Tasks;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize(): bool
    {
        $task = $this->route('task');
        $workspace = $task->boardList->board->workspace;

        // Check if the user has access to this workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            return false;
        }

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'board_list' => ['required', 'uuid'],
            'assigned_to' => ['nullable', 'string', 'max:36'],
            'points' => ['nullable', 'integer', Rule::in(Task::POINT_VALUES)],
            'priority' => ['sometimes', 'required', 'string', Rule::in(Task::PRIORITIES)],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'recurrence' => ['sometimes', 'nullable', 'string', Rule::in(Task::RECURRENCES)],
        ];
    }
}
