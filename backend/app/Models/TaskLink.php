<?php

namespace App\Models;

use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * "blocked_by": task_id waits on linked_task_id. "related" has no direction.
 */
class TaskLink extends Model
{
    use TableUUID;

    public const BLOCKED_BY = 'blocked_by';

    public const RELATED = 'related';

    protected $fillable = ['task_id', 'linked_task_id', 'type'];

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function linkedTask(): BelongsTo
    {
        return $this->belongsTo(Task::class, 'linked_task_id');
    }
}
