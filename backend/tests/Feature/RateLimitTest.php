<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RateLimitTest extends TestCase
{
    use RefreshDatabase;

    private const START = '/api/auth/google/redirect';

    public function test_one_visitor_reaching_the_sign_in_limit_does_not_block_others(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->fromVisitor('203.0.113.1')->get(self::START)->assertRedirect();
        }

        $this->fromVisitor('203.0.113.1')->get(self::START)->assertTooManyRequests();
        $this->fromVisitor('203.0.113.2')->get(self::START)->assertRedirect();
    }

    public function test_a_nonsense_forwarded_address_falls_back_to_the_connection(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->withHeader('X-Forwarded-For', "junk-$i")->get(self::START)->assertRedirect();
        }

        $this->withHeader('X-Forwarded-For', 'junk-again')->get(self::START)->assertTooManyRequests();
    }

    public function test_making_resumes_is_limited_per_account(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');
        for ($i = 0; $i < 20; $i++) {
            $this->postJson('/api/resumes')->assertCreated();
        }
        $this->postJson('/api/resumes')->assertTooManyRequests();
        // Everything else still works.
        $this->getJson('/api/resumes')->assertOk();

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->postJson('/api/resumes')->assertCreated();
    }

    public function test_resume_addresses_that_are_not_numbers_are_not_found(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->getJson('/api/resumes/abc')->assertNotFound();
        $this->getJson('/api/resumes/99999999999999999999999')->assertNotFound();
    }

    /** As it arrives in production: the visitor first, then the proxies. */
    private function fromVisitor(string $ip): static
    {
        return $this->withHeader('X-Forwarded-For', "$ip, 198.51.100.7, 10.0.0.1");
    }
}
