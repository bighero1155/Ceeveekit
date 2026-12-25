<?php

namespace App\Providers;

use App\Support\IdleTokens;
use App\Support\Visitor;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // A sign-in stays valid while it keeps being used (see IdleTokens).
        Sanctum::authenticateAccessTokensUsing(
            fn (PersonalAccessToken $token, bool $isValid) => $isValid && IdleTokens::isActive($token)
        );

        // Requests per minute. Without an account, per visitor...
        RateLimiter::for('sign-in', fn (Request $request) => Limit::perMinute(20)->by(Visitor::ip($request)));
        RateLimiter::for('shared', fn (Request $request) => Limit::perMinute(60)->by(Visitor::ip($request)));
        RateLimiter::for('shared-photo', fn (Request $request) => Limit::perMinute(30)->by(Visitor::ip($request)));
        // ...and signed in, per account. Autosave needs about 40.
        RateLimiter::for('account', fn (Request $request) => Limit::perMinute(240)->by($request->user()?->id ?: Visitor::ip($request)));
        RateLimiter::for('new-resume', fn (Request $request) => Limit::perMinute(20)->by($request->user()?->id ?: Visitor::ip($request)));

        // Anything else in the address is a 404, without asking the database.
        Route::pattern('resume', '[0-9]{1,18}');
        Route::pattern('version', '[0-9]{1,18}');
    }
}
