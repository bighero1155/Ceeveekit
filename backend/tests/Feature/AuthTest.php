<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_sign_up_and_login_no_longer_exist(): void
    {
        $this->postJson('/api/register', [])->assertNotFound();
        $this->postJson('/api/login', [])->assertNotFound();
        $this->postJson('/api/forgot-password', [])->assertNotFound();
    }

    public function test_guests_get_401_from_protected_endpoints(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $this->get('/api/resumes')->assertUnauthorized();
    }

    public function test_the_token_identifies_the_user(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('frontend')->plainTextToken;

        $this->withToken($token)->getJson('/api/user')->assertOk()->assertJsonPath('id', $user->id);
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('frontend')->plainTextToken;

        $this->withToken($token)->postJson('/api/logout')->assertNoContent();

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_name_can_be_changed_but_not_email(): void
    {
        $user = User::factory()->create(['email' => 'me@example.com']);

        $this->actingAs($user)
            ->putJson('/api/user', ['name' => 'New Name', 'email' => 'other@example.com'])
            ->assertOk()
            ->assertJsonPath('name', 'New Name')
            ->assertJsonPath('email', 'me@example.com');
    }
}
