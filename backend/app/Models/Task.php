<?php

namespace App\Models;

use App\Core\Services\Workspace\WorkspaceListService;
use App\Core\Support\UserPreferences;
use App\Observers\TaskObserver;
use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[ObservedBy(TaskObserver::class)]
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

    public const RECURRENCES = ['daily', 'weekly', 'fortnightly', 'monthly', 'yearly'];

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
        'due_date',
        'recurrence',
    ];

    protected function casts(): array
    {
        return [
            'list_entered_at' => 'datetime',
            'due_date' => 'date:Y-m-d',
            'archived_at' => 'datetime',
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

    /** Not archived, and not on an archived board. */
    public function scopeActive(Builder $query): void
    {
        $query->whereNull('tasks.archived_at')
            ->whereHas('boardList.board', fn (Builder $boards) => $boards->whereNull('boards.archived_at'));
    }

    /** In a column whose name contains one of the user's finished words. */
    public function scopeDone(Builder $query, User $user): void
    {
        $query->whereHas('boardList', fn (Builder $lists) => $lists
            ->whereRaw('LOWER(board_lists.name) REGEXP ?', [UserPreferences::doneListPattern($user)]));
    }

    public function scopeNotDone(Builder $query, User $user): void
    {
        $query->whereDoesntHave('boardList', fn (Builder $lists) => $lists
            ->whereRaw('LOWER(board_lists.name) REGEXP ?', [UserPreferences::doneListPattern($user)]));
    }

    /** Tasks in workspaces the user owns or belongs to. */
    public function scopeAccessibleTo(Builder $query, User $user): void
    {
        $workspaceIds = WorkspaceListService::workspacesForUser($user->id)->pluck('id');

        $query->whereHas('boardList.board', fn (Builder $boards) => $boards->whereIn('workspace_id', $workspaceIds));
    }

    /**
     * Everything a task card shows, so listing tasks does not query per row.
     */
    public function scopeForListing(Builder $query, User $user): void
    {
        $query->with(['boardList.board.workspace', 'user', 'assignedTo', 'labels'])
            ->withCount([
                'comments',
                'attachments',
                'checklistItems',
                'checklistItems as checklist_done_count' => fn (Builder $items) => $items->where('is_done', true),
                'blockers as open_blockers_count' => fn (Builder $blockers) => $blockers->whereNull('tasks.archived_at')->notDone($user),
            ]);
    }

    public function labels(): BelongsToMany
    {
        return $this->belongsToMany(Label::class)->orderBy('name');
    }

    public function checklistItems(): HasMany
    {
        return $this->hasMany(ChecklistItem::class)->orderBy('position')->orderBy('id');
    }

    /** Tasks this one waits on. */
    public function blockers(): BelongsToMany
    {
        return $this->belongsToMany(Task::class, 'task_links', 'task_id', 'linked_task_id')
            ->wherePivot('type', TaskLink::BLOCKED_BY);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(TaskActivity::class)->latest('id');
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
