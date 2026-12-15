<?php

namespace App\Http\Controllers;

use App\Core\Services\Task\MyWorkService;
use App\Http\Resources\Task\MyWorkTaskResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MyWorkController extends Controller
{
    /**
     * Tasks for the signed-in user's dashboard: what is assigned to them and what changed recently.
     */
    public function __invoke(Request $request, MyWorkService $myWork): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'assigned' => MyWorkTaskResource::collection($myWork->assignedTo($user)),
            'recent' => MyWorkTaskResource::collection($myWork->recentlyUpdated($user)),
        ]);
    }
}
