<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A copy of a resume as it was at some point. One is taken before the first
 * change of each editing session (at most every few minutes), and the
 * newest few are kept.
 */
class ResumeVersion extends Model
{
    /** How often a new copy may be taken while someone keeps editing. */
    public const INTERVAL_MINUTES = 10;

    /** How many copies to keep per resume. */
    public const KEEP = 30;

    protected $fillable = ['title', 'template', 'accent_color', 'paper_size', 'content', 'saved_at'];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'saved_at' => 'datetime',
        ];
    }

    public function resume(): BelongsTo
    {
        return $this->belongsTo(Resume::class);
    }
}
