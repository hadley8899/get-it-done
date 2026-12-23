<?php

namespace App\Observers;

use App\Core\Services\Notification\TaskNotifier;
use App\Models\TaskComment;

class TaskCommentObserver
{
    public function created(TaskComment $comment): void
    {
        TaskNotifier::commented($comment);
    }
}
