<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Passport\Passport;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps tokens issued to connected assistants on the MCP endpoint, where only the offered tools exist.
 * Without this they could call the whole REST API, including deletes and account changes.
 */
class RejectConnectorTokens
{
    public function handle(Request $request, Closure $next): Response
    {
        $clientId = $request->user()?->token()?->oauth_client_id;

        abort_if(
            $clientId !== null
                && Passport::client()->newQuery()->find($clientId)?->hasGrantType('authorization_code'),
            403,
            'This token can only be used with the assistant connector.',
        );

        return $next($request);
    }
}
