<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Fetches a resume photo from Google Drive for the PDF download.
 *
 * The browser can show a Drive image in an <img>, but isn't allowed to read
 * its bytes (Drive sends no CORS headers), and the PDF needs the bytes. So
 * the frontend asks here instead. Only Drive file ids are accepted, and the
 * address is built here, so this can't be used to fetch anything else.
 */
class DrivePhotoController extends Controller
{
    private const MAX_BYTES = 5 * 1024 * 1024;

    public function show(string $id): Response
    {
        abort_unless(preg_match('/^[\w-]{10,200}$/', $id), 404);

        try {
            $response = Http::timeout(10)
                // The PDF library reads JPEG and PNG only.
                ->withHeaders(['Accept' => 'image/jpeg,image/png'])
                ->get('https://drive.google.com/thumbnail', ['id' => $id, 'sz' => 'w600']);
        } catch (Throwable) {
            abort(502, 'Could not reach Google Drive.');
        }

        $type = strtolower(trim(explode(';', $response->header('Content-Type'))[0]));

        // Not shared publicly, deleted, or not an image: Drive answers with an
        // HTML page instead.
        abort_unless($response->successful() && in_array($type, ['image/jpeg', 'image/png'], true), 404, 'The photo could not be loaded from Google Drive.');
        abort_if(strlen($response->body()) > self::MAX_BYTES, 413, 'The photo is too large.');

        return response($response->body(), 200, [
            'Content-Type' => $type,
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }
}
