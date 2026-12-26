<?php

namespace App\Models;

use Database\Factories\ResumeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Resume extends Model
{
    /** @use HasFactory<ResumeFactory> */
    use HasFactory;

    /** Keep in sync with ResumeTemplate in frontend/src/types/resume.ts. */
    public const TEMPLATES = ['classic', 'modern', 'minimal', 'ats', 'professional', 'student', 'creative'];

    /** Keep in sync with PaperSize in frontend/src/lib/paper.ts. */
    public const PAPER_SIZES = ['a4', 'letter', 'folio', 'legal'];

    /** How many one account can keep, so nobody can fill the database. */
    public const MAX_PER_USER = 50;

    protected $fillable = ['title', 'template', 'accent_color', 'paper_size', 'content'];

    /** @var array<string, mixed> */
    protected $attributes = ['paper_size' => 'a4'];

    protected function casts(): array
    {
        return [
            'content' => 'array',
        ];
    }

    /**
     * The file id in a Google Drive link, or null. Keep in sync with
     * driveFileId() in frontend/src/lib/drive.ts.
     */
    public static function driveFileId(?string $link): ?string
    {
        $pattern = '~^https://drive\.google\.com/(?:file/(?:u/\d+/)?d/([\w-]{10,})|(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([\w-]{10,}))~';

        return $link && preg_match($pattern, $link, $m) ? ($m[1] ?: $m[2]) : null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function versions(): HasMany
    {
        return $this->hasMany(ResumeVersion::class);
    }

    /**
     * Keeps a copy of the resume as it is now (before a change is saved).
     * Unless $force, this happens at most every few minutes, so one editing
     * session gives one copy. Nothing is stored if the latest copy is the same.
     */
    public function snapshot(bool $force = false): ?ResumeVersion
    {
        $latest = $this->versions()->latest('id')->first();

        if (! $force && $latest?->created_at?->gt(now()->subMinutes(ResumeVersion::INTERVAL_MINUTES))) {
            return null;
        }
        if ($latest && $latest->content == $this->content && $latest->title === $this->title
            && $latest->template === $this->template && $latest->accent_color === $this->accent_color
            && $latest->paper_size === $this->paper_size) {
            return null;
        }

        $version = $this->versions()->create([
            'title' => $this->title,
            'template' => $this->template,
            'accent_color' => $this->accent_color,
            'paper_size' => $this->paper_size,
            'content' => $this->content,
            'saved_at' => $this->updated_at,
        ]);

        // Only keep the newest few.
        $keep = $this->versions()->latest('id')->limit(ResumeVersion::KEEP)->pluck('id');
        $this->versions()->whereNotIn('id', $keep)->delete();

        return $version;
    }

    /**
     * The structure every resume starts from. Keep in sync with
     * frontend/src/types/resume.ts.
     *
     * @return array<string, mixed>
     */
    public static function emptyContent(?User $user = null): array
    {
        return [
            'personal' => [
                'full_name' => $user?->name ?? '',
                'headline' => '',
                'email' => $user?->email ?? '',
                'phone' => '',
                'location' => '',
                'website' => '',
                'linkedin' => '',
                'photo_url' => '',
                'summary' => '',
            ],
            'experience' => [],
            'education' => [],
            'skills' => [],
            'projects' => [],
            'certifications' => [],
            'awards' => [],
            'languages' => [],
            'volunteering' => [],
            'references' => [],
            'custom' => [],
            'layout' => [
                'order' => ['summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'awards', 'languages', 'volunteering', 'references'],
                'hidden' => [],
                'titles' => [],
            ],
        ];
    }
}
