<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Sign-ins end after a stretch of not using the app, not a fixed time after
 * signing in: every request moves a token's last_used_at forward (Sanctum
 * does that), and a token is only refused once it has sat unused for
 * sanctum.idle_expiration minutes. Accounts and resumes are never removed
 * here; only the sign-in token is.
 */
class IdleTokens
{
    /** Minutes a sign-in may sit unused, or null for never. */
    public static function minutes(): ?int
    {
        return config('sanctum.idle_expiration') ?: null;
    }

    public static function isActive(PersonalAccessToken $token): bool
    {
        $minutes = self::minutes();

        return ! $minutes || ($token->last_used_at ?? $token->created_at)->gt(now()->subMinutes($minutes));
    }

    /**
     * Tokens unused for longer than the limit plus $graceHours.
     *
     * @return Builder<PersonalAccessToken>
     */
    public static function expired(int $graceHours = 0): Builder
    {
        $cutoff = now()->subMinutes((int) self::minutes())->subHours($graceHours);

        return PersonalAccessToken::query()->whereRaw('COALESCE(last_used_at, created_at) < ?', [$cutoff]);
    }
}
