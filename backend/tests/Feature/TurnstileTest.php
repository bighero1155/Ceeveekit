<?php

namespace Tests\Feature;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TurnstileTest extends TestCase
{
    private const START = '/api/auth/google/redirect';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.turnstile.secret' => 'test-secret',
            'services.google.client_id' => 'test-client',
            'services.google.redirect' => 'http://localhost:5173/api/auth/google/callback',
        ]);
        Http::preventStrayRequests();
    }

    public function test_a_confirmed_token_continues_to_google(): void
    {
        Http::fake(['challenges.cloudflare.com/*' => Http::response(['success' => true])]);

        $this->assertStringStartsWith('https://accounts.google.com/', $this->start('good-token'));

        Http::assertSent(fn (Request $request) => $request['secret'] === 'test-secret' && $request['response'] === 'good-token');
    }

    public function test_a_missing_or_malformed_token_is_refused_without_asking_cloudflare(): void
    {
        Http::fake();

        $this->assertRefused($this->start(null));
        $this->assertRefused($this->start(''));
        $this->assertRefused($this->start(['an', 'array']));
        $this->assertRefused($this->start(str_repeat('x', 2049)));

        Http::assertNothingSent();
    }

    public function test_a_rejected_token_is_refused(): void
    {
        Http::fake(['challenges.cloudflare.com/*' => Http::response(['success' => false, 'error-codes' => ['timeout-or-duplicate']])]);

        $this->assertRefused($this->start('used-token'));
    }

    public function test_sign_in_is_refused_when_cloudflare_cannot_be_reached(): void
    {
        Http::fake(fn () => throw new ConnectionException('timed out'));

        $this->assertRefused($this->start('good-token'));
    }

    public function test_the_check_is_off_without_a_secret_key(): void
    {
        config(['services.turnstile.secret' => null]);
        Http::fake();

        $this->assertStringStartsWith('https://accounts.google.com/', $this->start(null));

        Http::assertNothingSent();
    }

    private function start(mixed $token): string
    {
        $query = $token === null ? '' : '?'.http_build_query(['cf-turnstile-response' => $token]);

        return $this->get(self::START.$query)->assertRedirect()->headers->get('Location');
    }

    private function assertRefused(string $location): void
    {
        $this->assertStringStartsWith(config('app.frontend_url').'/login?error=', $location);
    }
}
