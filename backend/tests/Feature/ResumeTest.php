<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ResumeTest extends TestCase
{
    use RefreshDatabase;

    private function validPayload(array $overrides = []): array
    {
        $content = Resume::emptyContent();
        $content['personal']['full_name'] = 'Ada Lovelace';
        $content['experience'][] = [
            'id' => 'abc123',
            'position' => 'Engineer',
            'company' => 'Analytical Engines',
            'location' => 'London',
            'start_date' => '1842',
            'end_date' => '',
            'current' => true,
            'description' => "- Wrote the first program\n- Shipped it",
        ];

        return array_merge([
            'title' => 'My resume',
            'template' => 'modern',
            'accent_color' => '#0f766e',
            'content' => $content,
        ], $overrides);
    }

    public function test_index_lists_only_own_resumes(): void
    {
        $user = User::factory()->create();
        Resume::factory()->for($user)->create(['title' => 'Mine']);
        Resume::factory()->create(['title' => 'Someone else']);

        Sanctum::actingAs($user);

        $this->getJson('/api/resumes')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.title', 'Mine');
    }

    public function test_user_can_create_a_resume_prefilled_with_their_details(): void
    {
        $user = User::factory()->create(['name' => 'Grace Hopper']);
        Sanctum::actingAs($user);

        $this->postJson('/api/resumes')
            ->assertCreated()
            ->assertJsonPath('content.personal.full_name', 'Grace Hopper')
            ->assertJsonPath('content.personal.email', $user->email);

        $this->assertSame(1, $user->resumes()->count());
    }

    public function test_user_can_view_and_update_their_resume(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $this->getJson("/api/resumes/{$resume->id}")->assertOk()->assertJsonPath('id', $resume->id);

        $this->putJson("/api/resumes/{$resume->id}", $this->validPayload())
            ->assertOk()
            ->assertJsonPath('template', 'modern');

        $resume->refresh();
        $this->assertSame('Ada Lovelace', $resume->content['personal']['full_name']);
        $this->assertSame('Engineer', $resume->content['experience'][0]['position']);
    }

    public function test_update_validates_input(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $this->putJson("/api/resumes/{$resume->id}", $this->validPayload([
            'template' => 'nope',
            'accent_color' => 'red',
        ]))->assertUnprocessable()->assertJsonValidationErrors(['template', 'accent_color']);
    }

    public function test_photo_must_be_a_google_drive_file_link(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);
        $payload = $this->validPayload();
        $id = '1AbC_dEf-GhIjKlMnOpQrStUvWxYz0123';

        foreach ([
            '',
            "https://drive.google.com/file/d/{$id}/view?usp=sharing",
            "https://drive.google.com/file/u/0/d/{$id}/view",
            "https://drive.google.com/open?id={$id}",
            "https://drive.google.com/uc?export=view&id={$id}",
        ] as $link) {
            $payload['content']['personal']['photo_url'] = $link;
            $this->putJson("/api/resumes/{$resume->id}", $payload)->assertOk();
            $this->assertSame($link, (string) $resume->refresh()->content['personal']['photo_url']);
        }

        foreach ([
            'https://example.com/me.jpg',
            "https://drive.google.com/drive/folders/{$id}",
            "https://drive.google.com.evil.test/file/d/{$id}/view",
            'javascript:alert(1)',
        ] as $link) {
            $payload['content']['personal']['photo_url'] = $link;
            $this->putJson("/api/resumes/{$resume->id}", $payload)
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['content.personal.photo_url']);
        }
    }

    public function test_a_resume_can_be_long_but_not_huge(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);
        $payload = $this->validPayload();
        $job = [...$payload['content']['experience'][0], 'description' => str_repeat('a', 5000)];

        $payload['content']['experience'] = array_fill(0, 30, $job);
        $this->putJson("/api/resumes/{$resume->id}", $payload)->assertOk();

        $payload['content']['volunteering'] = array_fill(0, 30, $job);
        $this->putJson("/api/resumes/{$resume->id}", $payload)->assertUnprocessable()->assertJsonValidationErrors(['content']);
        $this->postJson('/api/resumes', $payload)->assertUnprocessable()->assertJsonValidationErrors(['content']);
    }

    public function test_unknown_content_keys_are_not_stored(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $payload = $this->validPayload();
        $payload['content']['personal']['injected'] = 'x';
        $payload['content']['secret'] = 'x';

        $this->putJson("/api/resumes/{$resume->id}", $payload)->assertOk();

        $content = $resume->refresh()->content;
        $this->assertArrayNotHasKey('secret', $content);
        $this->assertArrayNotHasKey('injected', $content['personal']);
    }

    public function test_users_cannot_touch_other_users_resumes(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/resumes/{$resume->id}")->assertForbidden();
        $this->putJson("/api/resumes/{$resume->id}", $this->validPayload())->assertForbidden();
        $this->postJson("/api/resumes/{$resume->id}/duplicate")->assertForbidden();
        $this->deleteJson("/api/resumes/{$resume->id}")->assertForbidden();

        $this->assertModelExists($resume);
    }

    public function test_user_can_duplicate_and_delete_a_resume(): void
    {
        $resume = Resume::factory()->create(['title' => 'Original']);
        Sanctum::actingAs($resume->user);

        $this->postJson("/api/resumes/{$resume->id}/duplicate")
            ->assertCreated()
            ->assertJsonPath('title', 'Original (copy)');

        $this->deleteJson("/api/resumes/{$resume->id}")->assertNoContent();
        $this->assertModelMissing($resume);
    }

    public function test_an_account_can_keep_a_limited_number_of_resumes(): void
    {
        $user = User::factory()->create();
        $resumes = Resume::factory()->for($user)->count(Resume::MAX_PER_USER - 1)->create();
        Resume::factory()->create(); // Someone else's doesn't count.
        Sanctum::actingAs($user);

        $this->postJson('/api/resumes')->assertCreated();

        $this->postJson('/api/resumes')
            ->assertConflict()
            ->assertJsonPath('message', 'You can save up to 50 resumes. Delete one you no longer need, then try again.');
        $this->postJson("/api/resumes/{$resumes[0]->id}/duplicate")->assertConflict();
        $this->assertSame(50, $user->resumes()->count());

        // The ones they have still work, and deleting one makes room.
        $this->putJson("/api/resumes/{$resumes[0]->id}", $this->validPayload())->assertOk();
        $this->deleteJson("/api/resumes/{$resumes[1]->id}")->assertNoContent();
        $this->postJson("/api/resumes/{$resumes[0]->id}/duplicate")->assertCreated();
    }

    public function test_a_resume_can_start_from_a_ready_made_type(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $payload = $this->validPayload(['title' => 'ATS resume', 'template' => 'ats', 'accent_color' => '#111111']);

        $this->postJson('/api/resumes', $payload)
            ->assertCreated()
            ->assertJsonPath('title', 'ATS resume')
            ->assertJsonPath('template', 'ats')
            ->assertJsonPath('content.experience.0.position', 'Engineer');
    }

    public function test_starter_content_is_checked_like_a_normal_save(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $payload = $this->validPayload(['template' => 'fancy']);
        $payload['content']['personal']['email'] = 'not-an-email';

        $this->postJson('/api/resumes', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['template', 'content.personal.email']);
    }

    public function test_every_new_template_can_be_saved(): void
    {
        $user = User::factory()->create();
        $resume = Resume::factory()->for($user)->create();
        Sanctum::actingAs($user);

        foreach (['ats', 'professional', 'student', 'creative'] as $template) {
            $this->putJson("/api/resumes/{$resume->id}", $this->validPayload(['template' => $template]))
                ->assertOk()
                ->assertJsonPath('template', $template);
        }
    }

    public function test_new_sections_custom_sections_and_layout_are_saved(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $payload = $this->validPayload();
        $payload['content']['certifications'][] = ['id' => 'c1', 'name' => 'AWS', 'issuer' => 'Amazon', 'date' => '2024-03', 'url' => ''];
        $payload['content']['awards'][] = ['id' => 'a1', 'title' => "Dean's List", 'issuer' => 'Uni', 'date' => '2023', 'description' => ''];
        $payload['content']['languages'][] = ['id' => 'l1', 'name' => 'Spanish', 'level' => 'Fluent'];
        $payload['content']['volunteering'][] = [
            'id' => 'v1', 'position' => 'Tutor', 'company' => 'Library', 'location' => '',
            'start_date' => '2022-01', 'end_date' => '', 'current' => true, 'description' => '**Taught** kids',
        ];
        $payload['content']['references'][] = ['id' => 'r1', 'name' => 'Jo', 'position' => 'Lead', 'company' => 'X', 'email' => 'jo@example.com', 'phone' => ''];
        $payload['content']['custom'][] = [
            'id' => 'seminars', 'title' => 'Seminars', 'items' => [
                ['id' => 'i1', 'title' => 'Laravel Live', 'subtitle' => 'Manila', 'date' => '2024-05', 'description' => '', 'extra' => 'dropped'],
            ],
        ];
        $payload['content']['layout'] = [
            'order' => ['summary', 'custom:seminars', 'experience', 'education', 'skills', 'projects', 'certifications', 'awards', 'languages', 'volunteering', 'references'],
            'hidden' => ['references'],
            'titles' => ['summary' => 'Career objective', 'custom:seminars' => 'Talks'],
        ];

        $this->putJson("/api/resumes/{$resume->id}", $payload)->assertOk();

        $content = $resume->refresh()->content;
        $this->assertSame('Fluent', $content['languages'][0]['level']);
        $this->assertSame('Laravel Live', $content['custom'][0]['items'][0]['title']);
        $this->assertArrayNotHasKey('extra', $content['custom'][0]['items'][0]);
        $this->assertSame('custom:seminars', $content['layout']['order'][1]);
        $this->assertSame(['references'], $content['layout']['hidden']);
        $this->assertSame('Career objective', $content['layout']['titles']['summary']);
        $this->assertSame('Tutor', $content['volunteering'][0]['position']);
    }

    public function test_layout_only_accepts_known_section_names(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $bad = $this->validPayload();
        $bad['content']['layout']['order'][] = 'hobbies';
        $this->putJson("/api/resumes/{$resume->id}", $bad)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['content.layout.order.10']);

        $bad = $this->validPayload();
        $bad['content']['layout']['titles'] = ['<script>' => 'x'];
        $this->putJson("/api/resumes/{$resume->id}", $bad)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['content.layout.titles']);
    }

    public function test_older_resumes_without_the_new_sections_still_save(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $payload = $this->validPayload();
        unset($payload['content']['certifications'], $payload['content']['custom'], $payload['content']['layout']);

        $this->putJson("/api/resumes/{$resume->id}", $payload)->assertOk();
    }

    public function test_index_includes_content_for_thumbnails(): void
    {
        $resume = Resume::factory()->create();
        Sanctum::actingAs($resume->user);

        $this->getJson('/api/resumes')->assertOk()->assertJsonStructure([['id', 'title', 'content' => ['personal']]]);
    }

    public function test_paper_size_defaults_to_a4_and_can_be_changed(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $id = $this->postJson('/api/resumes')->assertCreated()->assertJsonPath('paper_size', 'a4')->json('id');
        $this->postJson('/api/resumes', ['paper_size' => 'folio'])->assertCreated()->assertJsonPath('paper_size', 'folio');

        foreach (Resume::PAPER_SIZES as $size) {
            $this->putJson("/api/resumes/{$id}", $this->validPayload(['paper_size' => $size]))->assertOk()->assertJsonPath('paper_size', $size);
        }

        $this->putJson("/api/resumes/{$id}", $this->validPayload(['paper_size' => 'a3']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['paper_size']);

        // Older clients that don't send it keep the saved size.
        $this->putJson("/api/resumes/{$id}", $this->validPayload())->assertOk()->assertJsonPath('paper_size', 'legal');
    }
}
