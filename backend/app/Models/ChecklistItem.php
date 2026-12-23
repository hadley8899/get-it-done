<?php

namespace App\Models;

use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Model;

class ChecklistItem extends Model
{
    use TableUUID;

    protected $fillable = ['task_id', 'text', 'is_done', 'position'];

    protected function casts(): array
    {
        return ['is_done' => 'boolean'];
    }
}
