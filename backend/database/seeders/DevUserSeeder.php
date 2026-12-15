<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DevUserSeeder extends Seeder
{
    /**
     * Main account to log in with. Every seeded user's password is "password".
     */
    public const DEV = 'dev@get-it-done.test';

    public const ALEX = 'alex@get-it-done.test';

    public const SAM = 'sam@get-it-done.test';

    public const JORDAN = 'jordan@get-it-done.test';

    public const CASEY = 'casey@get-it-done.test';

    public const RILEY = 'riley@get-it-done.test';

    /**
     * @var array<string, string>
     */
    private const USERS = [
        self::DEV => 'Dev User',
        self::ALEX => 'Alex Morgan',
        self::SAM => 'Sam Patel',
        self::JORDAN => 'Jordan Lee',
        self::CASEY => 'Casey Brown',
    ];

    public function run(): void
    {
        foreach (self::USERS as $email => $name) {
            User::factory()->create(['name' => $name, 'email' => $email]);
        }

        User::factory()->unverified()->create(['name' => 'Riley Unverified', 'email' => self::RILEY]);
    }

    public static function user(string $email): User
    {
        return User::query()->where('email', $email)->firstOrFail();
    }
}
