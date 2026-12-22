<?php

namespace App\Core\Services\Auth;

use App\Exceptions\UserException;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Passport\ClientRepository;
use RuntimeException;

class LoginService
{
    /**
     * Sorts out the user login
     *
     * @param LoginRequest $request
     * @return JsonResponse
     * @throws UserException
     */
    public function login(LoginRequest $request): JsonResponse
    {
        return DB::transaction(function () use ($request): JsonResponse {
            $credentials = $request->safe()->only(['email', 'password']);
            // Serialize password verification, 2FA changes and token issuance for this account.
            $account = User::query()->where('email', $credentials['email'])->lockForUpdate()->first();
            if (!Auth::guard('web')->once($credentials) || $account === null) {
                throw UserException::invalidLogin();
            }

            if ($account->two_factor_confirmed_at !== null) {
                $code = $request->validated('code');
                if ($code === null) {
                    return response()->json(['requires_two_factor' => true])->header('Cache-Control', 'no-store');
                }
                app(TwoFactorService::class)->verify($account, $code);
            }

            return response()->json(['token' => $this->createPassportToken($account)])->header('Cache-Control', 'no-store');
        });
    }

    private function createPassportToken(User $user): string
    {
        try {
            return $user->createToken(UserSessionService::tokenName(request()->userAgent()))->accessToken;
        } catch (RuntimeException $exception) {
            if (!str_contains($exception->getMessage(), 'Personal access client not found')) {
                throw $exception;
            }

            $clientRepository = app(ClientRepository::class);
            $clientRepository->createPersonalAccessGrantClient(
                'Get It Done Personal Access Client',
                config('auth.guards.api.provider')
            );

            return $user->createToken(UserSessionService::tokenName(request()->userAgent()))->accessToken;
        }
    }
}
