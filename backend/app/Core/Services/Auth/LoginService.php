<?php

namespace App\Core\Services\Auth;

use App\Core\Services\Auth\UserSessionService;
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
        if (!Auth::attempt(['email' => $request->get('email'), 'password' => $request->get('password')])) {
            throw UserException::invalidLogin();
        }

        $user = Auth::user();

        // In the case that the user is null
        if ($user === null) {
            throw UserException::userNotFound();
        }

        $token = $user->must_change_password
            ? $this->issueTemporaryPasswordToken($user)
            : $this->createPassportToken($user);

        return response()->json(['token' => $token]);
    }

    private function issueTemporaryPasswordToken(User $authenticatedUser): string
    {
        return DB::transaction(function () use ($authenticatedUser): string {
            $user = User::query()->lockForUpdate()->findOrFail($authenticatedUser->id);
            if (!hash_equals($authenticatedUser->getAuthPassword(), $user->getAuthPassword())) {
                throw UserException::invalidLogin();
            }

            return $this->createPassportToken($user);
        });
    }

    private function createPassportToken($user): string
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
