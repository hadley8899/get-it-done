<?php

namespace Database\Factories;

use App\Models\BoardList;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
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
            'name' => rtrim($this->faker->sentence(5), '.'),
            'description' => $this->markdownDescription(),
            'points' => $this->faker->randomElement(Task::POINT_VALUES),
            'board_list_id' => BoardList::factory(),
        ];
    }

    /**
     * Build a short markdown description, the format the frontend renders.
     */
    private function markdownDescription(): string
    {
        $bullets = collect($this->faker->sentences($this->faker->numberBetween(2, 4)))
            ->map(fn (string $sentence): string => "- {$sentence}")
            ->implode("\n");

        return $this->faker->paragraph() . "\n\n**Acceptance criteria**\n\n" . $bullets;
    }
}
