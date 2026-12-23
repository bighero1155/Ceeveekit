<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * The signed-in user's own account. The email comes from Google and can't be
 * changed here; the display name can.
 */
class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->update($request->validate(['name' => ['required', 'string', 'max:255']]));

        return response()->json($user);
    }

    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();

        // There's no password to ask for, so they confirm by typing their email.
        $request->validate(
            ['email' => ['required', Rule::in([$user->email])]],
            ['email.in' => 'Type your email address exactly as shown.'],
        );

        $user->tokens()->delete();
        $user->delete(); // resumes go with it (cascadeOnDelete)

        return response()->json(null, 204);
    }
}
