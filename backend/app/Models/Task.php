<?php

namespace App\Models;

use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use HasFactory, TableUUID, SoftDeletes;

    public const TODO = 'todo';
    public const BLOCKED = 'blocked';
    public const IN_PROGRESS = 'in_progress';
    public const DONE = 'done';

    /** Story-point estimates a task may carry (Fibonacci, as in sprint planning). */
    public const POINT_VALUES = [1, 2, 3, 5, 8, 13, 21];

    public const DEFAULT_PRIORITY = 'normal';

    public const PRIORITIES = ['low', self::DEFAULT_PRIORITY, 'high', 'urgent'];

    protected $attributes = [
        'priority' => self::DEFAULT_PRIORITY,
    ];

    protected $fillable = [
        'user_id',
        'assigned_to',
        'board_list_id',
        'name',
        'description',
        'points',
        'priority',
        'position',
    ];

    protected function casts(): array
    {
        return [
            'list_entered_at' => 'datetime',
        ];
    }

    /**
     * Stamp when a task arrives in a column, however it gets there (create, move, edit).
     */
    protected static function booted(): void
    {
        static::saving(function (Task $task) {
            if (!$task->exists || $task->isDirty('board_list_id')) {
                $task->list_entered_at = now();
            }
        });
    }

    public function reference(): string
    {
        return ($this->boardList->board->workspace->task_prefix ?? 'TASK') . '-' . $this->id;
    }

    public function resolveRouteBindingQuery($query, $value, $field = null)
    {
        if ($field === 'uuid' && preg_match('/^([A-Z0-9]{1,10})-([1-9][0-9]{0,18})$/iD', $value, $matches)) {
            return $query->whereKey($matches[2])->whereHas(
                'boardList.board.workspace',
                fn ($workspaces) => $workspaces->where('task_prefix', strtoupper($matches[1])),
            );
        }

        return parent::resolveRouteBindingQuery($query, $value, $field);
    }

    public static function statuses(): array
    {
        return [
            self::TODO,
            self::BLOCKED,
            self::IN_PROGRESS,
            self::DONE,
        ];
    }

    /**
     * @return BelongsTo
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /**
     * @return BelongsTo
     */
    public function boardList(): BelongsTo
    {
        return $this->belongsTo(BoardList::class);
    }

    /**
     * @return HasMany
     */
    public function comments(): HasMany
    {
        return $this->hasMany(TaskComment::class);
    }

    public function taskComments(): HasMany
    {
        return $this->hasMany(TaskComment::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(TaskAttachment::class);
    }

    public function taskAttachments(): HasMany
    {
        return $this->attachments();
    }
}
