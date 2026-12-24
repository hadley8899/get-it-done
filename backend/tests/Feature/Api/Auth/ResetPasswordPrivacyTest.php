<?php

namespace Tests\Feature\Api\Auth;

use App\Models\User;
use Tests\Feature\Api\ApiTestCase;

class ResetPasswordPrivacyTest extends ApiTestCase
{
    public function test_a_wrong_reset_link_does_not_say_who_has_an_account(): void
    {
        User::factory()->create(['email' => 'known@example.com']);
        $details = ['token' => 'wrong', 'password' => 'NewSecret123!', 'password_confirmation' => 'NewSecret123!'];

        $known = $this->postJson('/user/forgot-password/reset', [...$details, 'email' => 'known@example.com'])->assertUnprocessable();
        $unknown = $this->postJson('/user/forgot-password/reset', [...$details, 'email' => 'unknown@example.com'])->assertUnprocessable();

        $this->assertSame($known->json(), $unknown->json());
    }
}
