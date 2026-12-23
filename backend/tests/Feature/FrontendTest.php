<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

/** In production the built frontend (public/app) is served by this app. */
class FrontendTest extends TestCase
{
    private string $public;

    protected function setUp(): void
    {
        parent::setUp();

        $this->public = sys_get_temp_dir().'/ceeveekit-public-'.uniqid();
        $this->app->usePublicPath($this->public);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->public);

        parent::tearDown();
    }

    private function build(): void
    {
        File::ensureDirectoryExists($this->public.'/app');
        File::put($this->public.'/app/index.html', '<!doctype html><div id="root"></div>');
    }

    public function test_without_a_build_the_home_page_describes_the_api(): void
    {
        $this->get('/')->assertOk()->assertJsonStructure(['name', 'api', 'frontend']);
    }

    public function test_every_page_gets_the_frontend_so_react_router_can_show_it(): void
    {
        $this->build();

        foreach (['/', '/privacy', '/terms', '/resumes/5/edit', '/r/abc'] as $page) {
            $response = $this->get($page)->assertOk();
            $this->assertStringContainsString('<div id="root">', $response->getContent());
            $this->assertStringStartsWith('text/html', $response->headers->get('Content-Type'));
        }
    }

    public function test_unknown_api_addresses_stay_json_404s(): void
    {
        $this->build();

        $this->getJson('/api/nothing-here')->assertNotFound()->assertJsonStructure(['message']);
        $this->get('/api/nothing-here')->assertNotFound()->assertHeader('Content-Type', 'application/json');
        $this->post('/privacy')->assertNotFound();
    }
}
