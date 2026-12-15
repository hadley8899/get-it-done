<?php

namespace Database\Factories;

use App\Models\Knowledgebase;
use App\Models\KnowledgebaseItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<KnowledgebaseItem>
 */
class KnowledgebaseItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'knowledgebase_id' => Knowledgebase::factory(),
            'name' => rtrim($this->faker->sentence(4), '.'),
            'contents' => implode("\n\n", $this->faker->paragraphs(3)),
        ];
    }
}
