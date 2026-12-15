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
            'hours_worked' => $this->hours_worked,
            'board_list' => $this->boardList->uuid,
            'assigned_to' => $this->assignedTo ? new UserBasicResource($this->assignedTo) : null,
            'description' => $this->description,
            'position' => $this->position,
            'comments_count' => $this->whenCounted('comments'),
            'attachments_count' => $this->whenCounted('attachments'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
