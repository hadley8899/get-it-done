<?php

namespace App\Core\Services\Notification;

use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\User;
use App\Notifications\TaskNotification;
use Illuminate\Support\Str;
use Throwable;

/**
 * Tells people about tasks. Nobody is told about their own actions, and only people who can
 * still open the task's workspace are told. A failed email never fails the change itself.
 */
class TaskNotifier
{
    public static function assigned(Task $task): void
    {
        self::send($task, [$task->assigned_to], 'assigned');
    }

    public static function commented(TaskComment $comment): void
    {
        $task = $comment->task;

        if ($task === null) {
            return;
        }

        $people = [$task->assigned_to, $task->user_id, ...$task->comments()->pluck('user_id')->all()];
        self::send($task, $people, 'comment', Str::limit($comment->comment, 200));
    }

    /**
     * @param array<int, int|null> $userIds
     */
    private static function send(Task $task, array $userIds, string $kind, ?string $excerpt = null): void
    {
        $actor = auth()->user();

        // Seeders and console work have no actor and notify nobody.
        if ($actor === null) {
            return;
        }

        $ids = array_diff(array_unique(array_filter($userIds)), [$actor->id]);
        $workspace = $task->boardList?->board?->workspace()->first();

        if ($ids === [] || $workspace === null) {
            return;
        }

        $notification = new TaskNotification($kind, $task->uuid, $task->reference(), $task->name, $actor->name, $excerpt);

        User::query()->whereIn('id', $ids)->get()
            ->filter(fn (User $user) => WorkspacePermissionService::userHasAccessToWorkspace($user, $workspace))
            ->each(function (User $user) use ($notification) {
                try {
                    $user->notifyNow($notification, ['database']);
                } catch (Throwable $error) {
                    report($error);
                }

                if (\App\Core\Support\UserPreferences::forUser($user)['email_notifications']) {
                    // Sent after the response, so a slow mail server does not slow the app.
                    defer(function () use ($user, $notification) {
                        try {
                            $user->notifyNow($notification, ['mail']);
                        } catch (Throwable $error) {
                            report($error);
                        }
                    });
                }
            });
    }
}
