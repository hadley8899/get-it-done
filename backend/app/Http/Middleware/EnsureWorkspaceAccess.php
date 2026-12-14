<?php

namespace App\Http\Middleware;

use App\Core\Services\Workspace\WorkspacePermissionService;
use App\Models\Workspace;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWorkspaceAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $workspace = $request->route('workspace')
            ?? $request->route('task')?->boardList?->board?->workspace;

        abort_unless(
            $workspace instanceof Workspace
                && WorkspacePermissionService::userHasAccessToWorkspace($request->user(), $workspace),
            404,
        );

        return $next($request);
    }
}
