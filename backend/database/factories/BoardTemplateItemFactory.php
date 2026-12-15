<?php

namespace Database\Factories;

use App\Models\BoardTemplate;
use App\Models\BoardTemplateItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BoardTemplateItem>
 */
class BoardTemplateItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'board_template_id' => BoardTemplate::factory(),
            'name' => $this->faker->randomElement(['Backlog', 'To do', 'In progress', 'Review', 'Done']),
            'description' => $this->faker->sentence(),
            'order' => $this->faker->numberBetween(1, 10),
        ];
    }
}
