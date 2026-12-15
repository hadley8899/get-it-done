<?php

namespace Database\Factories;

use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<TaskAttachment>
 */
class TaskAttachmentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'task_id' => Task::factory(),
            'user_id' => User::factory(),
            'original_name' => $this->faker->word() . '.txt',
            'storage_path' => 'task-attachments/' . Str::uuid() . '/' . Str::random(40) . '.txt',
            'disk' => 'local',
            'mime_type' => 'text/plain',
            'extension' => 'txt',
            'size_bytes' => $this->faker->numberBetween(200, 50000),
            'is_image' => false,
        ];
    }
}
