<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DrivePhotoController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ResumeController;
use App\Http\Controllers\Api\ResumeVersionController;
use App\Http\Controllers\Api\ShareController;
use Illuminate\Support\Facades\Route;

// Public read-only links to a resume (no sign-in).
// Limits are in AppServiceProvider.
Route::middleware('throttle:shared')->group(function () {
    Route::get('shared/{token}', [ShareController::class, 'show']);
    Route::get('shared/{token}/photo', [ShareController::class, 'photo'])->middleware('throttle:shared-photo');
});

// Signing in happens only through Google (routes/web.php), which hands the
// frontend a Sanctum token. Everything here needs that token.
Route::middleware(['auth:sanctum', 'throttle:account'])->group(function () {
    Route::get('user', [AuthController::class, 'user']);
    Route::post('logout', [AuthController::class, 'logout']);

    Route::put('user', [ProfileController::class, 'update']);
    Route::delete('user', [ProfileController::class, 'destroy']);

    Route::apiResource('resumes', ResumeController::class)->middlewareFor('store', 'throttle:new-resume');
    Route::post('resumes/{resume}/duplicate', [ResumeController::class, 'duplicate'])->middleware('throttle:new-resume');
    Route::post('resumes/{resume}/share', [ShareController::class, 'store']);
    Route::delete('resumes/{resume}/share', [ShareController::class, 'destroy']);

    Route::get('resumes/{resume}/versions', [ResumeVersionController::class, 'index']);
    Route::post('resumes/{resume}/versions', [ResumeVersionController::class, 'store']);
    Route::get('resumes/{resume}/versions/{version}', [ResumeVersionController::class, 'show']);

    // Photo bytes for the PDF download (see the controller for why).
    Route::get('drive-photos/{id}', [DrivePhotoController::class, 'show'])->middleware('throttle:30,1');
});
