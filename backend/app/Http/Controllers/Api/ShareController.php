<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resume;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

/**
 * Public read-only links. The owner turns a link on or off; anyone with the
 * link can view the resume (and download it) without signing in. Turning it
 * off and on again makes a new link, so an old one stops working.
 */
class ShareController extends Controller
{
    public function store(Resume $resume): JsonResponse
    {
        Gate::authorize('update', $resume);

        if (! $resume->share_token) {
            $resume->share_token = Str::random(40);
            $resume->save();
        }

        return response()->json(['share_token' => $resume->share_token]);
    }

    public function destroy(Resume $resume): Response
    {
        Gate::authorize('update', $resume);

        $resume->share_token = null;
        $resume->save();

        return response()->noContent();
    }

    /** What a visitor sees: the resume itself, nothing about the account. */
    public function show(string $token): JsonResponse
    {
        $resume = $this->find($token);

        return response()
            ->json($resume->only(['title', 'template', 'accent_color', 'paper_size', 'content', 'updated_at']))
            ->header('X-Robots-Tag', 'noindex');
    }

    /** The resume's photo, for the visitor's PDF download. */
    public function photo(string $token, DrivePhotoController $photos): Response
    {
        $id = Resume::driveFileId($this->find($token)->content['personal']['photo_url'] ?? '');
        abort_unless($id, 404);

        return $photos->show($id);
    }

    private function find(string $token): Resume
    {
        abort_unless(preg_match('/^[A-Za-z0-9]{40}$/', $token), 404);

        return Resume::where('share_token', $token)->firstOrFail();
    }
}
