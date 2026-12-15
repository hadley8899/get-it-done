<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed a fresh local database with realistic development data.
     *
     * Refuses to run when users already exist, so it can never add fake data to a
     * database holding real accounts (environment checks alone are not enough:
     * a server can run with APP_ENV=local). Use `php artisan migrate:fresh --seed`.
     */
    public function run(): void
    {
        if (User::query()->withTrashed()->exists()) {
            throw new RuntimeException(
                'Refusing to seed: the database already contains users. '
                . 'Development data is only seeded into an empty local database '
                . '(php artisan migrate:fresh --seed).'
            );
        }

        fake()->seed(20261215);

        $this->call([
            DevPassportClientSeeder::class,
            DevUserSeeder::class,
            DevBoardTemplateSeeder::class,
            DevWorkspaceSeeder::class,
            DevKnowledgebaseSeeder::class,
        ]);
    }
}
