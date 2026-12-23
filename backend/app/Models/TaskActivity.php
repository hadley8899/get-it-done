<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskActivity extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['task_id', 'user_id', 'action', 'details'];

    protected function casts(): array
    {
        return ['details' => 'array'];
    }

    public static function record(Task $task, string $action, array $details = []): void
    {
        static::query()->create([
            'task_id' => $task->id,
            'user_id' => auth()->id(),
            'action' => $action,
            'details' => $details ?: null,
        ]);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
