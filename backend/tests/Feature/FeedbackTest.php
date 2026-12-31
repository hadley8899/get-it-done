<?php

namespace Tests\Feature;

use App\Models\Feedback;
use App\Models\User;
use App\Notifications\FeedbackReceived;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class FeedbackTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        config(['support.email' => 'support@example.test']);
        $this->user = User::factory()->create(['name' => 'Jo Bloggs']);
    }

    private function signIn(): void
    {
        \Laravel\Passport\Passport::actingAs($this->user);
    }

    public function test_feedback_is_stored_and_emailed_so_support_can_reply(): void
    {
        $this->signIn();
        $this->postJson('/feedback', ['kind' => 'problem', 'message' => "It broke\nTwice", 'page' => '/settings?token=secret'])->assertCreated();

        $feedback = Feedback::query()->sole();
        $this->assertSame([$this->user->id, 'problem', '/settings'], [$feedback->user_id, $feedback->kind, $feedback->page]);
        Notification::assertSentOnDemand(FeedbackReceived::class, function (FeedbackReceived $notification, array $channels, object $notifiable): bool {
            $mail = $notification->toMail($notifiable);
            $this->assertContains('It broke', $mail->introLines);
            $this->assertSame('support@example.test', $notifiable->routes['mail']);

            return $mail->replyTo[0][0] === $this->user->email;
        });
        $this->artisan('feedback:list')->expectsOutputToContain('It broke')->assertSuccessful();
    }

    public function test_without_a_support_address_it_is_only_stored(): void
    {
        config(['support.email' => null]);
        $this->signIn();
        $this->postJson('/feedback', ['kind' => 'idea', 'message' => 'More'])->assertCreated();
        $this->assertDatabaseCount('feedback', 1);
        Notification::assertNothingSent();
    }

    public function test_guests_blanks_and_floods_are_refused(): void
    {
        $this->postJson('/feedback', ['kind' => 'idea', 'message' => 'More'])->assertUnauthorized();
        $this->signIn();
        $this->postJson('/feedback', ['kind' => 'rant'])->assertJsonValidationErrors(['kind', 'message']);
        for ($sent = 1; $sent < 20; $sent++) {
            $this->postJson('/feedback', ['kind' => 'idea', 'message' => 'More'])->assertCreated();
        }
        $this->postJson('/feedback', ['kind' => 'idea', 'message' => 'More'])->assertTooManyRequests();
    }

    public function test_the_message_is_kept_when_the_account_is_deleted(): void
    {
        $feedback = Feedback::query()->create(['user_id' => $this->user->id, 'kind' => 'idea', 'message' => 'More']);
        $this->user->forceDelete();
        $this->assertNull($feedback->fresh()->user_id);
    }
}
