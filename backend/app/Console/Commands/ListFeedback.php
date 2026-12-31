<?php

namespace App\Console\Commands;

use App\Models\Feedback;
use Illuminate\Console\Command;

class ListFeedback extends Command
{
    protected $signature = 'feedback:list {--limit=20 : How many to show, newest first}';

    protected $description = 'Show the feedback people have sent from the app';

    public function handle(): int
    {
        $feedback = Feedback::query()->with('user')->latest('id')->limit(max(1, (int) $this->option('limit')))->get();
        foreach ($feedback as $item) {
            $this->info($item->created_at->format('j M Y H:i').' | '.Feedback::KINDS[$item->kind].' | '.($item->user?->name ?? 'Deleted account').' '.($item->user?->email ?? '').' | '.($item->page ?? 'no page'));
            $this->line($item->message);
            $this->newLine();
        }
        if ($feedback->isEmpty()) {
            $this->line('No feedback yet.');
        }

        return self::SUCCESS;
    }
}
