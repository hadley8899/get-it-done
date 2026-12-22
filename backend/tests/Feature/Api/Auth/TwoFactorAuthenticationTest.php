<?php

namespace Tests\Feature\Api\Auth;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use PragmaRX\Google2FA\Google2FA;
use Tests\Feature\Api\ApiTestCase;

class TwoFactorAuthenticationTest extends ApiTestCase
{
    public function test_confirmed_authenticator_requires_single_use_codes_and_supports_recovery_and_disable(): void
    {
        $user = User::factory()->create();
        $credentials = ['email' => $user->email, 'password' => 'password'];
        $password = ['current_password' => 'password'];
        $current = $user->createToken('Current browser');
        $old = $user->createToken('Other device');
        $totp = new class extends Google2FA {
            public int $step = 1000000;

            public function getTimestamp()
            {
                return $this->step;
            }
        };
        $this->app->instance(Google2FA::class, $totp);

        $this->getJson('/user/two-factor')->assertUnauthorized();
        $this->withToken($current->accessToken)->getJson('/user/two-factor')->assertOk()->assertJsonPath('enabled', false);
        $this->postJson('/user/two-factor/setup', ['current_password' => 'wrong'])->assertUnprocessable();
        $setup = $this->postJson('/user/two-factor/setup', $password)->assertOk()->json();
        $secret = $setup['secret'];
        $this->assertStringStartsWith('data:image/svg+xml;base64,', $setup['qr_code']);
        $this->assertNotSame($secret, DB::table('users')->where('id', $user->id)->value('two_factor_secret'));
        $this->assertArrayNotHasKey('two_factor_secret', $user->fresh()->toArray());

        $this->postJson('/login', $credentials)->assertOk()->assertJsonStructure(['token']);
        $this->postJson('/user/two-factor/confirm', $password + ['code' => 'abcdef'])->assertUnprocessable();
        $confirmationCode = $totp->getCurrentOtp($secret);
        $codes = $this->postJson('/user/two-factor/confirm', $password + ['code' => $confirmationCode])
            ->assertOk()->assertJsonCount(8, 'recovery_codes')->json('recovery_codes');
        $this->assertTrue((bool) $old->getToken()->fresh()->revoked);
        $this->assertFalse((bool) $current->getToken()->fresh()->revoked);
        $this->assertNotContains($codes[0], $user->fresh()->two_factor_recovery_codes);
        $this->app['auth']->forgetGuards();
        $this->getJson('/user/two-factor')->assertOk()->assertJsonPath('enabled', true);
        $this->postJson('/user/two-factor/setup', $password)->assertConflict();

        $tokenCount = $user->tokens()->count();
        $this->postJson('/login', $credentials)->assertOk()->assertExactJson(['requires_two_factor' => true]);
        $this->postJson('/login', array_replace($credentials, ['password' => 'wrong', 'code' => $codes[0]]))->assertUnprocessable();
        $this->postJson('/login', $credentials + ['code' => 'invalid'])->assertUnprocessable();
        $this->assertSame($tokenCount, $user->tokens()->count());
        $totp->step++;
        $code = $totp->getCurrentOtp($secret);
        $this->postJson('/login', $credentials + ['code' => $code])->assertOk()->assertJsonStructure(['token']);
        $this->postJson('/login', $credentials + ['code' => $code])->assertUnprocessable();
        $this->postJson('/login', $credentials + ['code' => $codes[0]])->assertOk()->assertJsonStructure(['token']);
        $this->postJson('/login', $credentials + ['code' => $codes[0]])->assertUnprocessable();

        $newCodes = $this->postJson('/user/two-factor/recovery-codes', $password + ['code' => $codes[1]])
            ->assertOk()->assertJsonCount(8, 'recovery_codes')->json('recovery_codes');
        $this->postJson('/login', $credentials + ['code' => $codes[2]])->assertUnprocessable();
        $this->postJson('/user/two-factor/disable', $password + ['code' => $newCodes[0]])->assertOk();
        $this->assertNull($user->fresh()->two_factor_secret);
        $this->postJson('/login', $credentials)->assertOk()->assertJsonStructure(['token']);
    }

    public function test_invalid_codes_are_rate_limited_per_account(): void
    {
        $user = User::factory()->create();
        $user->forceFill([
            'two_factor_secret' => (new Google2FA())->generateSecretKey(),
            'two_factor_confirmed_at' => now(),
        ])->saveOrFail();
        $credentials = ['email' => $user->email, 'password' => 'password', 'code' => 'invalid'];
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/login', $credentials)->assertUnprocessable();
        }
        $this->postJson('/login', $credentials)->assertStatus(429);
        $this->assertSame(0, $user->tokens()->count());
    }
}
