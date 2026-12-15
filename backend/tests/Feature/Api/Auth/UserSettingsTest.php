<?php

namespace Tests\Feature\Api\Auth;

use App\Core\Support\UserPreferences;
use App\Models\User;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class UserSettingsTest extends ApiTestCase
{
    public function test_user_details_include_default_preferences(): void
    {
        Passport::actingAs(User::factory()->create());

        $this->getJson('/user/details')
            ->assertOk()
            ->assertJsonPath('data.timezone', null)
            ->assertJsonPath('data.preferences', UserPreferences::defaults());
    }

    public function test_preferences_save_partially_and_keep_other_values(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);

        $this->postJson('/user/preferences', ['theme' => 'dark', 'timezone' => 'America/New_York'])
            ->assertOk()
            ->assertJsonPath('data.preferences.theme', 'dark')
            ->assertJsonPath('data.timezone', 'America/New_York');

        $this->postJson('/user/preferences', ['density' => 'compact', 'done_words' => [' Done ', 'Ready for QA', 'done']])
            ->assertOk()
            ->assertJsonPath('data.preferences.theme', 'dark')
            ->assertJsonPath('data.preferences.density', 'compact')
            ->assertJsonPath('data.preferences.done_words', ['done', 'ready for qa']);

        $this->assertSame('America/New_York', $user->fresh()->timezone);
    }

    public function test_preferences_reject_invalid_values(): void
    {
        Passport::actingAs(User::factory()->create());

        $this->postJson('/user/preferences', [
            'theme' => 'purple',
            'timezone' => 'Mars/Olympus',
            'landing_page' => 'nowhere',
            'done_words' => ['fine', 'not (valid)'],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['theme', 'timezone', 'landing_page', 'done_words.1']);

        $this->postJson('/user/preferences', ['done_words' => []])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['done_words']);
    }

    public function test_dates_are_shown_in_the_users_timezone(): void
    {
        $user = User::factory()->create(['timezone' => 'Asia/Tokyo']);
        Passport::actingAs($user);
        $workspace = \App\Models\Workspace::factory()->create(['user_id' => $user->id]);
        $workspace->forceFill(['updated_at' => '2026-01-10 12:00:00'])->saveQuietly();

        $this->getJson('/workspaces')
            ->assertOk()
            ->assertJsonPath('data.0.updated_at', '2026-01-10 21:00:00');
    }

    public function test_sessions_list_the_users_devices_and_flag_the_current_one(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $current = $user->createToken('Mozilla/5.0 (Macintosh) Firefox/150.0');
        $user->createToken('Mozilla/5.0 (iPhone) Safari/605');
        $revoked = $user->createToken('Old laptop');
        $revoked->getToken()->revoke();
        $other->createToken('Someone else');

        $response = $this->withToken($current->accessToken)->getJson('/user/sessions')->assertOk();

        $response->assertJsonCount(2, 'data');
        $sessions = collect($response->json('data'))->keyBy('name');
        $this->assertTrue($sessions['Mozilla/5.0 (Macintosh) Firefox/150.0']['is_current']);
        $this->assertFalse($sessions['Mozilla/5.0 (iPhone) Safari/605']['is_current']);
    }

    public function test_a_session_can_be_revoked_but_not_another_users(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('This browser');
        $phone = $user->createToken('Phone');
        $otherUsers = User::factory()->create()->createToken('Theirs');

        $this->withToken($current->accessToken)->deleteJson('/user/sessions/'.$otherUsers->getToken()->id)->assertNotFound();
        $this->withToken($current->accessToken)->deleteJson('/user/sessions/'.$phone->getToken()->id)->assertOk();

        $this->assertTrue((bool) $phone->getToken()->fresh()->revoked);
        $this->assertFalse((bool) $otherUsers->getToken()->fresh()->revoked);
    }

    public function test_log_out_other_sessions_keeps_the_current_one(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('This browser');
        $phone = $user->createToken('Phone');
        $tablet = $user->createToken('Tablet');

        $this->withToken($current->accessToken)->postJson('/user/sessions/revoke-others')
            ->assertOk()
            ->assertJsonPath('revoked', 2);

        $this->assertFalse((bool) $current->getToken()->fresh()->revoked);
        $this->assertTrue((bool) $phone->getToken()->fresh()->revoked);
        $this->assertTrue((bool) $tablet->getToken()->fresh()->revoked);
    }

    public function test_a_user_whose_id_matches_the_token_client_id_stays_signed_in(): void
    {
        $client = app(ClientRepository::class)->personalAccessClient('users');
        $user = User::factory()->create(['id' => $client->getKey()]);

        $this->withToken($user->createToken('Browser')->accessToken)
            ->getJson('/user/details')
            ->assertOk()
            ->assertJsonPath('data.uuid', $user->uuid);
    }

    public function test_login_names_the_token_after_the_browser(): void
    {
        $user = User::factory()->create(['password' => bcrypt('password123')]);

        $this->withHeader('User-Agent', 'Mozilla/5.0 (X11; Linux) Chrome/140.0')
            ->postJson('/login', ['email' => $user->email, 'password' => 'password123'])
            ->assertOk();

        $this->assertSame('Mozilla/5.0 (X11; Linux) Chrome/140.0', $user->tokens()->latest()->first()->name);
    }
}
