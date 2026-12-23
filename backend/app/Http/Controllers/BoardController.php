<?php

namespace App\Http\Controllers;

use App\Core\Services\Auth\AuthHelper;
use App\Core\Services\Board\BoardCreateService;
use App\Core\Services\Board\BoardDeleteService;
use App\Core\Services\Board\BoardUpdateService;
use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Exceptions\BoardException;
use App\Exceptions\WorkspaceException;
use App\Http\Requests\Boards\StoreBoardRequest;
use App\Http\Requests\Boards\UpdateBoardRequest;
use App\Http\Resources\Board\BoardCollection;
use App\Http\Resources\Board\BoardResource;
use App\Models\Board;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class BoardController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @param Workspace $workspace
     * @return JsonResponse
     */
    public function index(Request $request, Workspace $workspace): JsonResponse
    {
        $boards = $workspace->boards()
            ->when(
                $request->boolean('archived'),
                fn ($query) => $query->whereNotNull('archived_at'),
                fn ($query) => $query->whereNull('archived_at'),
            )
            ->withCount(['tasks' => fn ($tasks) => $tasks->whereNull('tasks.archived_at')])
            ->orderBy('name')
            ->get();

        return response()->json(new BoardCollection(BoardResource::collection($boards)));
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param StoreBoardRequest $request
     * @param Workspace $workspace
     * @return JsonResponse
     * @throws BoardException
     * @throws Throwable
     */
    public function store(StoreBoardRequest $request, Workspace $workspace): JsonResponse
    {
        $board = (new BoardCreateService())->createBoard(
            $request->safe()->except(['image', 'board_template_uuid']),
            $workspace,
            $request->file('image'),
            $request->validated('board_template_uuid'),
        );
        return response()->json(new BoardResource($board), 201);
    }

    /**
     * Display the specified resource.
     *
     * @param Workspace $workspace
     * @param Board $board
     * @return JsonResponse
     * @throws WorkspaceException
     */
    public function show(Workspace $workspace, Board $board): JsonResponse
    {
        // Check if user has access to the workspace
        if (!WorkspacePermissionService::userHasAccessToWorkspace(AuthHelper::getLoggedInUser(), $workspace)) {
            throw WorkspaceException::workspaceNotFound();
        }

        return response()->json(new BoardResource($board));
    }

    public function cover(Workspace $workspace, Board $board): StreamedResponse
    {
        $path = $board->coverPath();
        $disk = Storage::disk('local');
        abort_unless($path !== null && $disk->exists($path), 404);

        return $disk->response($path, headers: [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Update the specified resource in storage.
     *
     * @param UpdateBoardRequest $request
     * @param Workspace $workspace
     * @param Board $board
     * @return JsonResponse
     * @throws WorkspaceException
     */
    public function update(UpdateBoardRequest $request, Workspace $workspace, Board $board): JsonResponse
    {
        $board = (new BoardUpdateService())->updateBoard(
            $board,
            $request->safe()->except(['image', 'remove_image']),
            $workspace,
            $request->file('image'),
            $request->boolean('remove_image'),
        );
        return response()->json(new BoardResource($board));
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param Workspace $workspace
     * @param Board $board
     * @return JsonResponse
     * @throws BoardException
     * @throws WorkspaceException
     */
    public function destroy(Workspace $workspace, Board $board): JsonResponse
    {
        (new BoardDeleteService())->deleteBoard($board, $workspace);

        return response()->json(null, 204);
    }
}
