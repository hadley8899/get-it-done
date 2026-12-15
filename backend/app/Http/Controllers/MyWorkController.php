<?php

namespace App\Http\Controllers;

use App\Core\Services\Task\MyWorkService;
use App\Http\Resources\Task\MyWorkTaskResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyWorkController extends Controller
{
    /**
     * Tasks for the signed-in user's dashboard: their open and recently finished tasks, and what changed recently.
     */
    public function __invoke(Request $request, MyWorkService $myWork): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'assigned' => MyWorkTaskResource::collection($myWork->assignedTo($user)),
            'done' => MyWorkTaskResource::collection($myWork->recentlyDone($user)),
            'done_count' => $myWork->doneCount($user),
            'recent' => MyWorkTaskResource::collection($myWork->recentlyUpdated($user)),
        ]);
    }
}
