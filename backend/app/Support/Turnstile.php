<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Cloudflare Turnstile: checks that a real person, not a bot, is starting a
 * sign-in. The widget on the sign-in page produces a one-time token (valid
 * for 5 minutes) that only Cloudflare can confirm.
 */
class Turnstile
{
    private const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    /** Off until TURNSTILE_SECRET_KEY is set. */
    public static function enabled(): bool
    {
        return filled(config('services.turnstile.secret'));
    }

    public static function passes(mixed $token): bool
    {
        if (! self::enabled()) {
            return true;
        }

        // Cloudflare's tokens are at most 2048 characters.
        if (! is_string($token) || $token === '' || strlen($token) > 2048) {
            return false;
        }

        try {
            $result = Http::asForm()->connectTimeout(5)->timeout(10)->post(self::VERIFY_URL, [
                'secret' => config('services.turnstile.secret'),
                'response' => $token,
            ]);
        } catch (Throwable $e) {
            Log::warning('Turnstile could not be reached', ['exception' => $e->getMessage()]);

            return false;
        }

        if ($result->json('success') === true) {
            return true;
        }

        // "invalid-input-secret" here means TURNSTILE_SECRET_KEY is wrong.
        Log::warning('Turnstile check failed', ['status' => $result->status(), 'errors' => $result->json('error-codes')]);

        return false;
    }
}
