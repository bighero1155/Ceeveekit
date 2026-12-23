<?php

use App\Support\IdleTokens;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Removes sign-in tokens nobody has used for longer than the idle limit
// (config/sanctum.php). Only tokens: accounts and resumes are never removed.
Artisan::command('tokens:prune-idle', function () {
    if (! IdleTokens::minutes()) {
        $this->info('Sign-ins never expire; nothing to prune.');

        return;
    }

    $this->info('Removed '.IdleTokens::expired(graceHours: 24)->delete().' unused sign-in tokens.');
})->purpose('Delete sign-in tokens that have sat unused past the idle limit');

// Needs the scheduler running: see "Deploying" in the README.
Schedule::command('tokens:prune-idle')->daily();
