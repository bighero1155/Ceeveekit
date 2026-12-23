<?php

namespace Database\Factories;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Resume>
 */
class ResumeFactory extends Factory
{
    public function definition(): array
    {
        $content = Resume::emptyContent();
        $content['personal']['full_name'] = fake()->name();
        $content['personal']['email'] = fake()->safeEmail();
        $content['personal']['headline'] = fake()->jobTitle();

        return [
            'user_id' => User::factory(),
            'title' => fake()->jobTitle().' Resume',
            'template' => 'classic',
            'accent_color' => '#2563eb',
            'content' => $content,
        ];
    }
}
