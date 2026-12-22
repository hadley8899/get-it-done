<?php

namespace Tests\Feature\Api\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class TemporaryPasswordTest extends ApiTestCase
{
    public function test_a_temporary_password_only_allows_password_replacement_and_old_tokens_are_revoked(): void
    {
        Notification::fake();
        $temporaryPassword = 'temporary-password-123';
        $newPassword = 'personal-password-456';
        $user = User::factory()->create([
            'password' => Hash::make($temporaryPassword),
            'must_change_password' => true,
        ]);

        $user->createToken('First temporary session');
        $user->createToken('Second temporary session');
        $this->assertSame(2, $user->tokens()->where('revoked', false)->count());
        Passport::actingAs($user);
        $this->getJson('/user/details')
            ->assertOk()->assertJsonPath('data.must_change_password', true);
        $this->getJson('/workspaces')->assertForbidden()->assertJsonPath('code', 'password_change_required');

        $this->postJson('/user/change-password', [
            'current_password' => $temporaryPassword,
            'new_password' => $temporaryPassword,
            'new_password_repeat' => $temporaryPassword,
        ])->assertUnprocessable();
        $this->assertTrue($user->fresh()->must_change_password);

        $this->postJson('/user/change-password', [
            'current_password' => $temporaryPassword,
            'new_password' => $newPassword,
            'new_password_repeat' => $newPassword,
        ])->assertOk();
        $this->assertFalse($user->fresh()->must_change_password);

        $this->assertSame(2, $user->tokens()->where('revoked', true)->count());
        $this->assertTrue(Hash::check($newPassword, $user->fresh()->password));
        Passport::actingAs($user->fresh());
        $this->getJson('/workspaces')->assertOk();
        Notification::assertNothingSent();
    }
}
