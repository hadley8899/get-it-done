<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFeedbackRequest;
use App\Models\Feedback;
use App\Notifications\FeedbackReceived;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

class FeedbackController extends Controller
{
    public function store(StoreFeedbackRequest $request): JsonResponse
    {
        $feedback = Feedback::query()->create([
            'user_id' => $request->user()->id,
            'kind' => $request->validated('kind'),
            'message' => $request->validated('message'),
            // Codes and searches go after "?" and "#", so they are left out.
            'page' => Str::limit((string) preg_replace('/[?#].*$/s', '', (string) $request->validated('page')), 250, '') ?: null,
            'browser' => Str::limit((string) $request->userAgent(), 250, ''),
        ]);

        if (config('support.email')) {
            // After the reply, so a slow or broken mail server never loses the message or holds anybody up.
            defer(fn () => Notification::route('mail', config('support.email'))->notify(new FeedbackReceived($feedback)));
        }

        return response()->json(['message' => 'Thank you. We have got your feedback.'], 201);
    }
}
