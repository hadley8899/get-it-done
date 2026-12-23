<?php

namespace App\Exceptions;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Laravel\Passport\Exceptions\AuthenticationException as OAuthAuthenticationException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * A list of exception types with their corresponding custom log levels.
     *
     * @var array<class-string<\Throwable>, \Psr\Log\LogLevel::*>
     */
    protected $levels = [
        //
    ];

    /**
     * A list of the exception types that are not reported.
     *
     * @var array<int, class-string<\Throwable>>
     */
    protected $dontReport = [
        //
    ];

    /**
     * A list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
        'code',
    ];

    /**
     * Register the exception handling callbacks for the application.
     *
     * @return void
     */
    public function register()
    {
        $this->reportable(function (Throwable $e) {
            //
        });
    }

    /**
     * The assistant connector needs two different answers from the rest of the app.
     */
    protected function unauthenticated($request, AuthenticationException $exception)
    {
        // MCP clients start the sign-in from a 401, whatever Accept header they send.
        if ($request->is('mcp')) {
            return response()->json(['message' => $exception->getMessage()], 401);
        }

        // Someone on the OAuth approval page who is not signed in yet.
        if ($exception instanceof OAuthAuthenticationException) {
            return redirect()->guest(route('login'));
        }

        return parent::unauthenticated($request, $exception);
    }
}
