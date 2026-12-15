<?php

namespace Database\Factories;

use App\Models\Knowledgebase;
use App\Models\KnowledgebaseCategory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Knowledgebase>
 */
class KnowledgebaseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'category_id' => KnowledgebaseCategory::factory(),
            'name' => Str::title($this->faker->words(3, true)),
            'description' => $this->faker->sentence(),
        ];
    }
}
