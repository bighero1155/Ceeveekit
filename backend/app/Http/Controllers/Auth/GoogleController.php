<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\IdleTokens;
use App\Support\Turnstile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;
use Throwable;

/**
 * "Continue with Google". These are full-page browser redirects, not API
 * calls, so they live in routes/web.php: the session stores Socialite's
 * `state` value, which stops someone from slipping their own Google login
 * into your browser.
 *
 * At the end we hand the frontend the same kind of Sanctum token that
 * email/password login returns.
 */
class GoogleController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        // Stops bots here. The callback can't be used to skip this: it needs
        // the `state` that only this redirect puts in the session.
        if (! Turnstile::passes($request->query('cf-turnstile-response'))) {
            return $this->toFrontend('/login', ['error' => 'The security check did not go through. Please try again.']);
        }

        // Only the basics: name, email, and whether Google has verified it.
        return Socialite::driver('google')->scopes(['openid', 'email', 'profile'])->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        // The user clicked "Cancel" on Google's screen.
        if ($request->has('error')) {
            return $this->toFrontend('/login', ['error' => 'Google sign-in was cancelled.']);
        }

        try {
            /** @var GoogleUser $google */
            $google = Socialite::driver('google')->user();
        } catch (Throwable $e) {
            Log::warning('Google sign-in failed', ['exception' => $e->getMessage()]);

            return $this->toFrontend('/login', ['error' => 'Google sign-in failed. Please try again.']);
        }

        if (! $google->getEmail() || ! ($google->user['email_verified'] ?? false)) {
            return $this->toFrontend('/login', ['error' => 'Your Google account has no verified email address.']);
        }

        $user = $this->findOrCreateUser($google);

        if (! $user) {
            return $this->toFrontend('/login', ['error' => 'This email address already belongs to an account that uses a different Google sign-in.']);
        }

        // Clear out this user's expired tokens, in case the scheduler isn't running.
        if (IdleTokens::minutes()) {
            IdleTokens::expired()->whereMorphedTo('tokenable', $user)->delete();
        }

        $token = $user->createToken('frontend')->plainTextToken;

        // In the #fragment, so the token never reaches a server log or a
        // Referer header.
        return redirect()->away(config('app.frontend_url').'/auth/callback#token='.urlencode($token));
    }

    /** Null when the email belongs to an account linked to another Google account. */
    private function findOrCreateUser(GoogleUser $google): ?User
    {
        $email = strtolower($google->getEmail());

        // 1. Signed in with Google before.
        $user = User::where('google_id', $google->getId())->first();

        // 2. Has an email/password account with this address. Google has
        //    verified they own it, so it's safe to link the two.
        $user ??= User::where('email', $email)->first();

        // That account already belongs to another Google account. An address can
        // be given to someone new (at a company, say), who must not get the
        // previous owner's resumes with it.
        if ($user?->google_id && $user->google_id !== $google->getId()) {
            return null;
        }

        // 3. New here.
        $user ??= new User(['name' => $google->getName() ?: strstr($email, '@', true), 'email' => $email]);

        $user->google_id = $google->getId();
        $user->email_verified_at ??= now();
        $user->save();

        return $user;
    }

    /** Sends the browser back to a frontend page, e.g. /login?error=... */
    private function toFrontend(string $path, array $query = []): RedirectResponse
    {
        $url = config('app.frontend_url').$path;

        return redirect()->away($query ? $url.'?'.http_build_query($query) : $url);
    }
}
