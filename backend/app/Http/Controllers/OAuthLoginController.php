<?php

namespace App\Http\Controllers;

use App\Core\Services\Auth\TwoFactorService;
use App\Http\Middleware\EnsureOAuthSessionIsCurrent;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OAuthLoginController extends Controller
{
    public function __construct(private readonly TwoFactorService $twoFactor)
    {
    }

    public function show(): Response
    {
        return response()->view('oauth.login')->header('X-Frame-Options', 'DENY');
    }

    /**
     * @throws ValidationException
     */
    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);
        $code = trim((string) $request->input('code'));

        // The same rules as the app's own sign-in (LoginService): a password alone must not be enough here.
        $account = DB::transaction(function () use ($credentials, $code): User {
            $account = User::query()->where('email', $credentials['email'])->lockForUpdate()->first();

            if (! Auth::guard('web')->validate($credentials) || $account === null) {
                throw ValidationException::withMessages(['email' => 'Those sign-in details are not correct.']);
            }

            if ($account->must_change_password) {
                throw ValidationException::withMessages(['email' => 'Change your temporary password in Get It Done first.']);
            }

            if ($account->two_factor_confirmed_at !== null) {
                if ($code === '') {
                    throw ValidationException::withMessages(['code' => 'Enter your two-factor code.']);
                }

                $this->twoFactor->verify($account, $code);
            }

            return $account;
        });

        Auth::guard('web')->login($account);
        $request->session()->regenerate();
        $request->session()->put(EnsureOAuthSessionIsCurrent::KEY, EnsureOAuthSessionIsCurrent::stamp($account));

        return redirect()->intended(route('login'))->with('signedIn', true);
    }

    /**
     * "Not you?" on the approval page: sign out and come back to the same approval afterwards.
     */
    public function logout(Request $request): RedirectResponse
    {
        $returnTo = url()->previous();

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        $request->session()->put('url.intended', $returnTo);

        return redirect()->route('login');
    }
}
