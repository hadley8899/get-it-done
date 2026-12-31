<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Feedback extends Model
{
    public const KINDS = ['problem' => 'Problem', 'idea' => 'Idea', 'other' => 'Something else'];

    protected $table = 'feedback';

    protected $fillable = ['user_id', 'kind', 'message', 'page', 'browser'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
