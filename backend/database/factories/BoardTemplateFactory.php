<?php

namespace Database\Factories;

use App\Models\BoardTemplate;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<BoardTemplate>
 */
class BoardTemplateFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => Str::title($this->faker->unique()->words(2, true)),
            'description' => $this->faker->sentence(),
        ];
    }
}
