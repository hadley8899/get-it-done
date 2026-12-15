<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;

class DevPassportClientSeeder extends Seeder
{
    /**
     * Create the personal access client used for login tokens.
     *
     * Bearer auth fails when the personal access client's id equals the user's id
     * (both "1" after migrate:fresh), so a second client is created and client 1 is
     * revoked, leaving the active client on id 2.
     */
    public function run(ClientRepository $clients): void
    {
        $provider = config('auth.guards.api.provider');

        $clients->createPersonalAccessGrantClient('Get It Done Personal Access Client', $provider);
        $clients->createPersonalAccessGrantClient('Get It Done Personal Access Client 2', $provider);

        Client::query()->whereKey(1)->update(['revoked' => true]);
    }
}
