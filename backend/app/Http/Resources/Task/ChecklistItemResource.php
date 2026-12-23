<?php

namespace App\Http\Resources\Task;

use Illuminate\Http\Resources\Json\JsonResource;

class ChecklistItemResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['uuid' => $this->uuid, 'text' => $this->text, 'is_done' => $this->is_done];
    }
}
