<?php

namespace Database\Factories;

use App\Models\Workspace;
use App\Models\WorkspaceInvite;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<WorkspaceInvite>
 */
class WorkspaceInviteFactory extends Factory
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
            'email' => $this->faker->unique()->safeEmail(),
            'user_id' => fn (array $attributes): int => Workspace::query()->findOrFail($attributes['workspace_id'])->user_id,
            'expires_at' => now()->addDays(7),
        ];
    }

    /**
     * An invite whose expiry date has passed.
     */
    public function expired(): static
    {
        return $this->state(fn (): array => ['expires_at' => now()->subDay()]);
    }
}
