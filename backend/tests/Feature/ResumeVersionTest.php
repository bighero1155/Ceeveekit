<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\ResumeVersion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ResumeVersionTest extends TestCase
{
    use RefreshDatabase;

    private function save(Resume $resume, string $title): void
    {
        $this->putJson("/api/resumes/{$resume->id}", [
            'title' => $title,
            'template' => $resume->template,
            'accent_color' => $resume->accent_color,
            'content' => $resume->fresh()->content,
        ])->assertOk();
    }

    public function test_the_state_before_an_editing_session_is_kept(): void
    {
        $resume = Resume::factory()->create(['title' => 'Original']);
        Sanctum::actingAs($resume->user);

        $this->save($resume, 'First edit');
        $this->save($resume, 'Second edit');

        // Only one copy for the session: the original.
        $this->assertSame(['Original'], $resume->versions()->pluck('title')->all());

        // A later session keeps what the resume looked like at its start.
        $this->travel(ResumeVersion::INTERVAL_MINUTES + 1)->minutes();
        $this->save($resume, 'Next day');

        $this->getJson("/api/resumes/{$resume->id}/versions")
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.title', 'Second edit')
            ->assertJsonPath('1.title', 'Original')
            ->assertJsonMissingPath('0.content');
    }

    public function test_saving_without_changes_takes_no_copy(): void
    {
        $resume = Resume::factory()->create(['title' => 'Same']);
        Sanctum::actingAs($resume->user);

        // The first save may tidy the stored JSON (empty strings become null).
        $this->save($resume, 'Same');
        $count = $resume->versions()->count();

        $this->travel(ResumeVersion::INTERVAL_MINUTES + 1)->minutes();
        $this->save($resume, 'Same');

        $this->assertSame($count, $resume->versions()->count());
    }

    public function test_only_the_newest_copies_are_kept(): void
    {
        $resume = Resume::factory()->create();
        for ($i = 0; $i < ResumeVersion::KEEP + 5; $i++) {
            $resume->update(['title' => "v{$i}"]);
            $resume->snapshot(force: true);
        }

        $this->assertSame(ResumeVersion::KEEP, $resume->versions()->count());
        $this->assertSame('v'.(ResumeVersion::KEEP + 4), $resume->versions()->latest('id')->first()->title);
    }

    public function test_a_version_can_be_read_and_a_copy_forced(): void
    {
        $resume = Resume::factory()->create(['title' => 'Now']);
        Sanctum::actingAs($resume->user);

        $id = $this->postJson("/api/resumes/{$resume->id}/versions")->assertCreated()->json('id');
        // Nothing changed since, so a second forced copy is skipped.
        $this->postJson("/api/resumes/{$resume->id}/versions")->assertOk()->assertJsonPath('id', null);

        $this->getJson("/api/resumes/{$resume->id}/versions/{$id}")
            ->assertOk()
            ->assertJsonPath('title', 'Now')
            ->assertJsonPath('content.personal.full_name', $resume->content['personal']['full_name']);
    }

    public function test_versions_are_private_to_the_owner(): void
    {
        $resume = Resume::factory()->create();
        $version = $resume->snapshot(force: true);
        $other = Resume::factory()->create();

        Sanctum::actingAs($other->user);
        $this->getJson("/api/resumes/{$resume->id}/versions")->assertForbidden();
        $this->getJson("/api/resumes/{$resume->id}/versions/{$version->id}")->assertForbidden();
        $this->postJson("/api/resumes/{$resume->id}/versions")->assertForbidden();
        // A version id from another resume isn't reachable through your own.
        $this->getJson("/api/resumes/{$other->id}/versions/{$version->id}")->assertNotFound();
    }

    public function test_versions_are_removed_with_the_resume(): void
    {
        $resume = Resume::factory()->create();
        $resume->snapshot(force: true);
        Sanctum::actingAs($resume->user);

        $this->deleteJson("/api/resumes/{$resume->id}")->assertNoContent();
        $this->assertSame(0, ResumeVersion::count());
    }
}
