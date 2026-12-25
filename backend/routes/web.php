<?php

use App\Http\Controllers\Auth\GoogleController;
use Illuminate\Support\Facades\Route;

// "Continue with Google": browser redirects, not JSON, so they need the
// session (web middleware). Under /api/ so the Vite proxy forwards them,
// and the callback URL matches the one registered with Google.
Route::middleware('throttle:sign-in')->prefix('api/auth/google')->group(function () {
    Route::get('redirect', [GoogleController::class, 'redirect'])->name('google.redirect');
    Route::get('callback', [GoogleController::class, 'callback'])->name('google.callback');
});

/*
 * The user interface lives in ../frontend. In development Vite serves it. In
 * production `npm run build:deploy` puts it in public/app, and every page
 * that isn't /api is answered with its index.html so React Router can take
 * over (the web server serves public/app/assets itself).
 */
$frontend = fn () => is_file($index = public_path('app/index.html'))
    ? response(file_get_contents($index), 200, ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-cache'])
    : response()->json([
        'name' => config('app.name'),
        'api' => url('/api'),
        'frontend' => config('app.frontend_url'),
    ]);

Route::get('/', $frontend);

// Any method, so a POST to an unknown address is a 404 rather than a 405.
Route::any('{path}', function () use ($frontend) {
    // Unknown API addresses stay JSON 404s.
    abort_if(request()->is('api', 'api/*') || ! request()->isMethod('GET'), 404);

    return $frontend();
})->where('path', '.*')->fallback();
