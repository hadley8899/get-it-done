<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'unread_count' => $user->unreadNotifications()->count(),
            'data' => $user->notifications()->limit(30)->get()->map(fn ($notification) => [
                ...$notification->data,
                'id' => $notification->id,
                'read_at' => $notification->read_at,
                'created_at' => $notification->created_at,
            ]),
        ]);
    }

    /** Marks one notification read, or all of them. */
    public function read(Request $request, ?string $notification = null): JsonResponse
    {
        $request->user()->unreadNotifications()
            ->when($notification, fn ($query) => $query->whereKey($notification))
            ->update(['read_at' => now()]);

        return response()->json(['success' => true]);
    }
}
