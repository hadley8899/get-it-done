<?php

use App\Http\Middleware\EnsurePasswordChanged;
use App\Mcp\Servers\GetItDoneServer;
use Illuminate\Support\Facades\Route;
use Laravel\Mcp\Facades\Mcp;
use Laravel\Passport\Http\Middleware\CheckToken;

// Discovery metadata and client registration. Registration is public, so it is rate limited.
Route::middleware('throttle:20,1,mcp-oauth')->group(fn () => Mcp::oauthRoutes());

Mcp::web('/mcp', GetItDoneServer::class)
    ->middleware(['auth:api', CheckToken::using('mcp:use'), EnsurePasswordChanged::class, 'throttle:120,1,mcp']);
