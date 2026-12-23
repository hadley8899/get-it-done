<?php

namespace App\Http\Resources\Task;

use App\Http\Resources\User\UserBasicResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param Request $request
     * @return array
     */
    public function toArray($request): array
    {
        return [
            'uuid' => $this->uuid,
            'reference' => $this->reference(),
            'name' => $this->name,
            'user' => new UserBasicResource($this->user),
            'points' => $this->points,
            'priority' => $this->priority,
            'due_date' => $this->due_date?->format('Y-m-d'),
            'recurrence' => $this->recurrence,
            'archived_at' => $this->archived_at,
            'labels' => LabelResource::collection($this->labels),
            'checklist_count' => $this->whenCounted('checklistItems'),
            'checklist_done_count' => $this->whenHas('checklist_done_count'),
            'open_blockers_count' => $this->whenHas('open_blockers_count'),
            'board_list' => $this->boardList->uuid,
            'assigned_to' => $this->assignedTo ? new UserBasicResource($this->assignedTo) : null,
            'description' => $this->description,
            'position' => $this->position,
            'list_entered_at' => $this->list_entered_at,
            'comments_count' => $this->whenCounted('comments'),
            'attachments_count' => $this->whenCounted('attachments'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
