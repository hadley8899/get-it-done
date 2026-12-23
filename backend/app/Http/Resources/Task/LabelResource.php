<?php

namespace App\Http\Resources\Task;

use Illuminate\Http\Resources\Json\JsonResource;

class LabelResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['uuid' => $this->uuid, 'name' => $this->name, 'color' => $this->color];
    }
}
