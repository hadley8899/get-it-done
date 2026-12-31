<?php

namespace App\Notifications;

use App\Models\Feedback;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Not queued, as it is sent after the reply and must not depend on a queue worker. */
class FeedbackReceived extends Notification
{
    public function __construct(public Feedback $feedback) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $name = $this->feedback->user?->name ?: 'Somebody';
        $email = $this->feedback->user?->email;
        $message = (new MailMessage)
            ->subject('Feedback from '.$name.': '.Feedback::KINDS[$this->feedback->kind])
            ->greeting($name.' sent feedback')
            ->line('Page: '.($this->feedback->page ?? 'not known'))
            ->lines(preg_split('/\R+/', $this->feedback->message));

        return $email ? $message->replyTo($email, $name)->line('Reply to this email to answer '.$name.'.') : $message;
    }
}
