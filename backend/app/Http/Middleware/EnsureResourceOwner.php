<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureResourceOwner
{
    public function handle(Request $request, Closure $next, string $parameter): Response
    {
        $resource = $request->route($parameter);
        abort_unless($resource instanceof Model && $resource->user_id === $request->user()->id, 404);

        return $next($request);
    }
}
