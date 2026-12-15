<?php

namespace Database\Factories;

use App\Models\KnowledgebaseCategory;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<KnowledgebaseCategory>
 */
class KnowledgebaseCategoryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'name' => Str::title($this->faker->unique()->words(2, true)),
            'description' => $this->faker->sentence(),
        ];
    }
}
