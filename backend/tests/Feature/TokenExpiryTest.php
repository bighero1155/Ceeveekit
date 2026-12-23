<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class TokenExpiryTest extends TestCase
{
    use RefreshDatabase;

    private function request(string $token)
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($token)->getJson('/api/user');
    }

    public function test_a_sign_in_that_keeps_being_used_does_not_expire(): void
    {
        $this->assertSame(60 * 24 * 30, config('sanctum.idle_expiration'));
        $this->assertNull(config('sanctum.expiration'));

        $token = User::factory()->create()->createToken('frontend')->plainTextToken;

        // Used every few weeks for most of a year: still signed in.
        for ($i = 0; $i < 12; $i++) {
            $this->travel(25)->days();
            $this->request($token)->assertOk();
        }
    }

    public function test_a_sign_in_unused_for_30_days_expires_but_the_account_and_resumes_stay(): void
    {
        $user = User::factory()->create();
        $resume = Resume::factory()->for($user)->create();
        $token = $user->createToken('frontend')->plainTextToken;

        $this->travel(29)->days();
        $this->request($token)->assertOk();

        $this->travel(31)->days();
        $this->request($token)->assertUnauthorized();

        // The clean-up allows one extra day before removing it.
        $this->travel(2)->days();
        $this->artisan('tokens:prune-idle')->assertSuccessful();
        $this->assertSame(0, $user->tokens()->count());
        $this->assertModelExists($user);
        $this->assertModelExists($resume);
    }

    public function test_pruning_keeps_tokens_still_in_use(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('old-but-active')->plainTextToken;

        // Created 40 days ago but used 20 days ago: counts from last use.
        $this->travel(20)->days();
        $this->request($token)->assertOk();
        $this->travel(20)->days();

        $this->artisan('tokens:prune-idle')->assertSuccessful();
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_signing_in_clears_out_that_users_expired_tokens(): void
    {
        $user = User::factory()->create(['google_id' => 'g-1', 'email' => 'me@example.com']);
        $other = User::factory()->create();

        $this->travel(-40)->days();
        $user->createToken('old');
        $other->createToken('old');
        $this->travelBack();
        $user->createToken('recent');

        $googleUser = (new SocialiteUser)
            ->setRaw(['sub' => 'g-1', 'email' => 'me@example.com', 'email_verified' => true])
            ->map(['id' => 'g-1', 'email' => 'me@example.com', 'name' => 'Me']);
        Socialite::shouldReceive('driver->user')->andReturn($googleUser);

        $this->get('/api/auth/google/callback?code=abc')->assertRedirect();

        $this->assertEqualsCanonicalizing(['recent', 'frontend'], $user->tokens()->pluck('name')->all());
        // Someone else's tokens are left for the daily clean-up.
        $this->assertSame(1, $other->tokens()->count());
    }

    public function test_unused_tokens_are_pruned_daily(): void
    {
        $event = collect($this->app->make(Schedule::class)->events())
            ->first(fn ($e) => str_contains($e->command, 'tokens:prune-idle'));

        $this->assertNotNull($event);
        $this->assertSame('0 0 * * *', $event->expression);
    }
}
