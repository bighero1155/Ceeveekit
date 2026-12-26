<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class GoogleLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_redirect_sends_the_browser_to_google_asking_only_for_basic_info(): void
    {
        config(['services.google.client_id' => 'test-client', 'services.google.redirect' => 'http://localhost:5173/api/auth/google/callback']);

        $location = $this->get('/api/auth/google/redirect')->assertRedirect()->headers->get('Location');

        $this->assertStringStartsWith('https://accounts.google.com/o/oauth2/auth', $location);
        parse_str(parse_url($location, PHP_URL_QUERY), $query);
        $this->assertEqualsCanonicalizing(['openid', 'email', 'profile'], explode(' ', $query['scope']));
    }

    public function test_a_new_google_user_gets_a_verified_account_and_a_token(): void
    {
        $this->fakeGoogle('g-123', 'New.Person@Gmail.com', 'New Person');

        $location = $this->get('/api/auth/google/callback?code=abc&state=xyz')->assertRedirect()->headers->get('Location');

        $this->assertStringStartsWith(config('app.frontend_url').'/auth/callback#token=', $location);

        $user = User::firstWhere('email', 'new.person@gmail.com');
        $this->assertSame('New Person', $user->name);
        $this->assertSame('g-123', $user->google_id);
        $this->assertTrue($user->hasVerifiedEmail());

        // The token in the URL works against the API.
        $token = urldecode(substr($location, strpos($location, '#token=') + 7));
        $this->withToken($token)->getJson('/api/user')->assertOk()->assertJsonPath('email', 'new.person@gmail.com');
    }

    public function test_an_existing_account_with_that_email_is_linked_not_duplicated(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'me@example.com']);
        $this->fakeGoogle('g-456', 'me@example.com', 'Me');

        $this->get('/api/auth/google/callback?code=abc')->assertRedirect();

        $this->assertSame(1, User::count());
        $this->assertSame('g-456', $user->fresh()->google_id);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_a_returning_google_user_is_found_by_google_id_even_after_changing_email(): void
    {
        $user = User::factory()->create(['email' => 'renamed@example.com', 'google_id' => 'g-789']);
        $this->fakeGoogle('g-789', 'old@gmail.com', 'Me');

        $this->get('/api/auth/google/callback?code=abc')->assertRedirect();

        $this->assertSame(1, User::count());
        $this->assertSame('renamed@example.com', $user->fresh()->email);
    }

    public function test_another_google_account_with_the_same_email_does_not_take_over_the_account(): void
    {
        $user = User::factory()->create(['email' => 'jane@company.com', 'google_id' => 'g-first-jane']);
        $this->fakeGoogle('g-second-jane', 'jane@company.com', 'Jane');

        $location = $this->get('/api/auth/google/callback?code=abc')->headers->get('Location');

        $this->assertStringStartsWith(config('app.frontend_url').'/login?error=', $location);
        $this->assertSame('g-first-jane', $user->fresh()->google_id);
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_unverified_google_emails_are_refused(): void
    {
        $this->fakeGoogle('g-1', 'x@example.com', 'X', emailVerified: false);

        $location = $this->get('/api/auth/google/callback?code=abc')->headers->get('Location');

        $this->assertStringStartsWith(config('app.frontend_url').'/login?error=', $location);
        $this->assertSame(0, User::count());
    }

    public function test_cancelling_on_googles_screen_goes_back_to_login(): void
    {
        $location = $this->get('/api/auth/google/callback?error=access_denied')->headers->get('Location');

        $this->assertStringStartsWith(config('app.frontend_url').'/login?error=', $location);
    }

    public function test_an_account_is_deleted_by_typing_its_email(): void
    {
        $user = User::factory()->create(['email' => 'me@example.com', 'password' => null, 'google_id' => 'g-1']);
        $token = $user->createToken('frontend')->plainTextToken;

        $this->withToken($token)->deleteJson('/api/user', ['email' => 'wrong@example.com'])->assertJsonValidationErrors('email');
        $this->withToken($token)->deleteJson('/api/user', ['email' => 'me@example.com'])->assertNoContent();

        $this->assertModelMissing($user);
    }

    private function fakeGoogle(string $id, string $email, string $name, bool $emailVerified = true): void
    {
        $googleUser = (new SocialiteUser)
            ->setRaw(['sub' => $id, 'email' => $email, 'email_verified' => $emailVerified])
            ->map(['id' => $id, 'email' => $email, 'name' => $name]);

        Socialite::shouldReceive('driver->user')->andReturn($googleUser);
    }
}
