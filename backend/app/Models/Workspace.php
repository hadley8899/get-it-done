<?php

namespace App\Models;

use App\Traits\TableUUID;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Workspace extends Model
{
    use HasFactory, SoftDeletes, TableUUID;

    protected $fillable = [
        'user_id',
        'name',
        'description',
    ];

    protected static function booted(): void
    {
        static::creating(function (Workspace $workspace) {
            $name = strtoupper(Str::ascii($workspace->name));
            $workspace->task_prefix = substr(preg_replace('/[^A-Z0-9]/', '', $name), 0, 10) ?: 'TASK';
        });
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
    public function members(): HasMany
    {
        return $this->hasMany(WorkspaceMember::class);
    }

    /**
     * @return HasMany
     */
    public function boards(): HasMany
    {
        return $this->hasMany(Board::class);
    }

    public function knowledgebaseCategories(): HasMany
    {
        return $this->hasMany(KnowledgebaseCategory::class);
    }
}
