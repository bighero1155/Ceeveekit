<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreResumeRequest;
use App\Http\Requests\UpdateResumeRequest;
use App\Models\Resume;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ResumeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->resumes()
                ->latest('updated_at')
                // content is included so the list can show a thumbnail.
                ->get(['id', 'title', 'template', 'accent_color', 'paper_size', 'content', 'updated_at'])
        );
    }

    public function store(StoreResumeRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $resume = $request->user()->addResume(new Resume([
            'title' => $validated['title'] ?? 'Untitled resume',
            'template' => $validated['template'] ?? 'classic',
            'accent_color' => $validated['accent_color'] ?? '#2563eb',
            'paper_size' => $validated['paper_size'] ?? 'a4',
            'content' => $validated['content'] ?? Resume::emptyContent($request->user()),
        ]));

        return response()->json($resume, 201);
    }

    public function show(Resume $resume): JsonResponse
    {
        Gate::authorize('view', $resume);

        return response()->json($resume);
    }

    public function update(UpdateResumeRequest $request, Resume $resume): JsonResponse
    {
        $attributes = $request->resumeAttributes();

        if ((clone $resume)->fill($attributes)->isDirty()) {
            // Keep the state from before this editing session (see snapshot()).
            $resume->snapshot();
            $resume->update($attributes);
        }

        return response()->json($resume);
    }

    public function duplicate(Request $request, Resume $resume): JsonResponse
    {
        Gate::authorize('view', $resume);

        // A copy starts private: the share link belongs to the original.
        $copy = $resume->replicate(['share_token']);
        $copy->title = $resume->title.' (copy)';
        $request->user()->addResume($copy);

        return response()->json($copy, 201);
    }

    public function destroy(Resume $resume): JsonResponse
    {
        Gate::authorize('delete', $resume);

        $resume->delete();

        return response()->json(null, 204);
    }
}
