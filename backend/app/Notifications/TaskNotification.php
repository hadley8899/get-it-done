<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TaskNotification extends Notification
{
    public function __construct(
        public readonly string $kind,
        public readonly string $taskUuid,
        public readonly string $reference,
        public readonly string $taskName,
        public readonly string $actor,
        public readonly ?string $excerpt = null,
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'kind' => $this->kind,
            'task_uuid' => $this->taskUuid,
            'reference' => $this->reference,
            'task_name' => $this->taskName,
            'actor' => $this->actor,
            'excerpt' => $this->excerpt,
        ];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $action = $this->kind === 'assigned' ? 'assigned you to' : 'commented on';
        $mail = (new MailMessage())
            ->subject("{$this->reference}: {$this->actor} {$action} {$this->taskName}")
            ->line("{$this->actor} {$action} {$this->reference} \"{$this->taskName}\".");

        if ($this->excerpt !== null) {
            $mail->line($this->excerpt);
        }

        return $mail
            ->action('Open task', rtrim(config('app.frontend_url'), '/') . "/tasks/{$this->reference}")
            ->line('You can turn these emails off in Settings.');
    }
}
