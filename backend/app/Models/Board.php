<?php

namespace App\Models;

use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

class Board extends Model
{
    use HasFactory, TableUUID, SoftDeletes;

    /**
     * @var string[] $fillable
     */
    protected $fillable = [
        'workspace_id',
        'user_id',
        'name',
        'description',
        'color',
        'icon',
    ];

    protected function casts(): array
    {
        return ['archived_at' => 'datetime'];
    }

    /**
     * @return BelongsTo
     */
    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    /**
     * @return BelongsTo
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany
     */
    public function boardLists(): HasMany
    {
        return $this->hasMany(BoardList::class);
    }

    public function tasks(): HasManyThrough
    {
        return $this->hasManyThrough(Task::class, BoardList::class);
    }

    public function coverPath(): ?string
    {
        if (!preg_match('#^/?(?:storage/)?board-images/([^/]+)$#', $this->image ?? '', $matches)) {
            return null;
        }

        return 'board-images/' . $matches[1];
    }
}
