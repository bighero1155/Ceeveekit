<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resume;
use App\Models\ResumeVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Earlier versions of a resume. Restoring happens in the editor: it loads a
 * version and saves it like any other change, so it can be undone.
 */
class ResumeVersionController extends Controller
{
    public function index(Resume $resume): JsonResponse
    {
        Gate::authorize('view', $resume);

        return response()->json(
            $resume->versions()->latest('id')->get(['id', 'title', 'template', 'saved_at', 'created_at'])
        );
    }

    public function show(Resume $resume, ResumeVersion $version): JsonResponse
    {
        Gate::authorize('view', $resume);
        abort_unless($version->resume_id === $resume->id, 404);

        return response()->json($version->only(['id', 'title', 'template', 'accent_color', 'paper_size', 'content', 'saved_at', 'created_at']));
    }

    /** Keeps the current state right now, e.g. just before restoring an older one. */
    public function store(Resume $resume): JsonResponse
    {
        Gate::authorize('update', $resume);

        $version = $resume->snapshot(force: true);

        return response()->json(['id' => $version?->id], $version ? 201 : 200);
    }
}
