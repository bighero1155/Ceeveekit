<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'google_id',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function resumes(): HasMany
    {
        return $this->hasMany(Resume::class);
    }

    /**
     * Saves a new resume to this account, or answers 409 when it is full.
     * The account is locked while counting, so requests sent at the same
     * moment can't go over the limit together.
     */
    public function addResume(Resume $resume): Resume
    {
        return DB::transaction(function () use ($resume) {
            static::whereKey($this->id)->lockForUpdate()->first();

            abort_if(
                $this->resumes()->count() >= Resume::MAX_PER_USER,
                409,
                'You can save up to '.Resume::MAX_PER_USER.' resumes. Delete one you no longer need, then try again.',
            );

            $this->resumes()->save($resume);

            return $resume;
        });
    }
}
