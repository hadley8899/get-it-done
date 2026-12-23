<?php

namespace App\Http\Resources\Task;

use App\Core\Support\UserPreferences;
use App\Http\Resources\User\UserBasicResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A task with enough board and workspace context to be listed outside its board.
 */
class MyWorkTaskResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $board = $this->boardList->board;

        return [
            'uuid' => $this->uuid,
            'reference' => $this->reference(),
            'name' => $this->name,
            'list_name' => $this->boardList->name,
            'is_done' => UserPreferences::isDoneListName($request->user(), $this->boardList->name),
            'board' => ['uuid' => $board->uuid, 'name' => $board->name],
            'workspace' => ['uuid' => $board->workspace->uuid, 'name' => $board->workspace->name],
            'assigned_to' => $this->assignedTo ? new UserBasicResource($this->assignedTo) : null,
            'points' => $this->points,
            'priority' => $this->priority,
            'due_date' => $this->due_date?->format('Y-m-d'),
            'recurrence' => $this->recurrence,
            'archived_at' => $this->archived_at,
            'labels' => LabelResource::collection($this->labels),
            'checklist_count' => $this->whenCounted('checklistItems'),
            'checklist_done_count' => $this->whenHas('checklist_done_count'),
            'open_blockers_count' => $this->whenHas('open_blockers_count'),
            'comments_count' => $this->whenCounted('comments'),
            'attachments_count' => $this->whenCounted('attachments'),
            'updated_at' => $this->updated_at,
        ];
    }
}
