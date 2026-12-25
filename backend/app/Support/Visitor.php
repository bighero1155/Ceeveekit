<?php

namespace App\Support;

use Illuminate\Http\Request;

class Visitor
{
    /**
     * The visitor's own address, for rate limits.
     *
     * Requests pass through Vercel and then Render, and each adds to
     * X-Forwarded-For, so $request->ip() is one of their servers: everyone
     * would share one limit, and a single bot could use it up for all. The
     * first address is the visitor. Someone calling Render directly can make
     * it up, so use this only to keep visitors apart, never to trust one.
     */
    public static function ip(Request $request): string
    {
        $first = trim(explode(',', (string) $request->header('X-Forwarded-For'))[0]);

        return filter_var($first, FILTER_VALIDATE_IP) ?: (string) $request->ip();
    }
}
