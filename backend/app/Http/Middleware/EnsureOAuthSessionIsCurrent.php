<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * A browser left signed in on the approval page must not outlive a password or two-factor change.
 */
class EnsureOAuthSessionIsCurrent
{
    public const KEY = 'oauth_account_stamp';

    public static function stamp(User $user): string
    {
        return hash('sha256', implode('|', [$user->password, $user->two_factor_confirmed_at, (int) $user->must_change_password]));
    }

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->is('oauth/authorize') ? Auth::guard('web')->user() : null;

        if ($user !== null && $request->session()->get(self::KEY) !== self::stamp($user->fresh())) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();

            return redirect()->guest(route('login'));
        }

        return $next($request);
    }
}
