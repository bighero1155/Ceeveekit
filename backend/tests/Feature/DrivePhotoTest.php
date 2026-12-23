<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DrivePhotoTest extends TestCase
{
    use RefreshDatabase;

    private const ID = '1AbCdEfGhIjKlMnOp';

    public function test_it_returns_the_image_from_drive(): void
    {
        Http::fake(['drive.google.com/*' => Http::response('JPEGBYTES', 200, ['Content-Type' => 'image/jpeg'])]);

        $this->actingAs(User::factory()->create())
            ->get('/api/drive-photos/'.self::ID)
            ->assertOk()
            ->assertHeader('Content-Type', 'image/jpeg');

        Http::assertSent(fn (Request $r) => str_starts_with($r->url(), 'https://drive.google.com/thumbnail?id='.self::ID));
    }

    public function test_a_file_that_is_not_shared_gives_404(): void
    {
        // Drive answers private files with an HTML sign-in page.
        Http::fake(['drive.google.com/*' => Http::response('<html>', 200, ['Content-Type' => 'text/html'])]);

        $this->actingAs(User::factory()->create())->getJson('/api/drive-photos/'.self::ID)->assertNotFound();
    }

    public function test_only_drive_ids_are_accepted(): void
    {
        Http::fake();

        $this->actingAs(User::factory()->create())->getJson('/api/drive-photos/short')->assertNotFound();
        Http::assertNothingSent();
    }

    public function test_guests_cannot_use_it(): void
    {
        $this->getJson('/api/drive-photos/'.self::ID)->assertUnauthorized();
    }
}
