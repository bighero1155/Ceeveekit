<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShareTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_turn_a_share_link_on_and_off(): void
    {
        $resume = Resume::factory()->create(['title' => 'Shared one']);
        Sanctum::actingAs($resume->user);

        $token = $this->postJson("/api/resumes/{$resume->id}/share")->assertOk()->json('share_token');
        $this->assertSame(40, strlen($token));

        // Asking again keeps the same link.
        $this->postJson("/api/resumes/{$resume->id}/share")->assertJsonPath('share_token', $token);
        $this->getJson("/api/resumes/{$resume->id}")->assertJsonPath('share_token', $token);

        $this->deleteJson("/api/resumes/{$resume->id}/share")->assertNoContent();
        $this->assertNull($resume->refresh()->share_token);
        $this->getJson("/api/shared/{$token}")->assertNotFound();
    }

    public function test_anyone_with_the_link_can_view_without_signing_in(): void
    {
        $resume = Resume::factory()->create(['title' => 'Public', 'share_token' => str_repeat('a', 40)]);

        $this->getJson('/api/shared/'.str_repeat('a', 40))
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex')
            ->assertJsonPath('title', 'Public')
            ->assertJsonMissingPath('user_id')
            ->assertJsonMissingPath('id')
            ->assertJsonMissingPath('share_token');

        $this->getJson('/api/shared/'.str_repeat('b', 40))->assertNotFound();
        $this->getJson('/api/shared/short')->assertNotFound();
    }

    public function test_other_users_cannot_share_someone_elses_resume(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson("/api/resumes/{$resume->id}/share")->assertForbidden();
        $this->deleteJson("/api/resumes/{$resume->id}/share")->assertForbidden();
    }

    public function test_a_duplicate_does_not_copy_the_share_link(): void
    {
        $resume = Resume::factory()->create(['share_token' => str_repeat('c', 40)]);
        Sanctum::actingAs($resume->user);

        $this->postJson("/api/resumes/{$resume->id}/duplicate")->assertCreated()->assertJsonPath('share_token', null);
    }

    public function test_shared_photo_comes_from_the_resumes_drive_link(): void
    {
        Http::fake(['drive.google.com/*' => Http::response('jpeg-bytes', 200, ['Content-Type' => 'image/jpeg'])]);

        $content = Resume::emptyContent();
        $content['personal']['photo_url'] = 'https://drive.google.com/file/d/abcdefghijkl123/view';
        Resume::factory()->create(['share_token' => str_repeat('d', 40), 'content' => $content]);
        Resume::factory()->create(['share_token' => str_repeat('e', 40)]);

        $this->get('/api/shared/'.str_repeat('d', 40).'/photo')->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        Http::assertSent(fn ($request) => str_contains($request->url(), 'id=abcdefghijkl123'));

        // No photo set.
        $this->get('/api/shared/'.str_repeat('e', 40).'/photo')->assertNotFound();
    }
}
