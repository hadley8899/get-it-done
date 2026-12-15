<?php

namespace App\Core\Services\Auth;

use App\Core\Services\Auth\UserSessionService;
use App\Http\Requests\Auth\RegisterUserRequest;
use App\Models\User;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Laravel\Facades\Image;
use Laravel\Passport\ClientRepository;
use RuntimeException;

class RegisterService
{
    /**
     * Deals with registering a new user
     *
     * @param RegisterUserRequest $request
     * @return JsonResponse
     * @throws ValidationException
     */
    public function register(RegisterUserRequest $request): JsonResponse
    {
        // Check if we have an image
        $avatar = request('avatar');
        if ($avatar) {
            $imagePath = $avatar->store('profile', 'public');

            Image::decodePath(Storage::disk('public')->path($imagePath))
                ->cover(1000, 1000)
                ->save();
            $imageArray = ['avatar' => $imagePath];
        }

        // Get the data for the user from the request
        $postArray = $request->validated();

        // Encrypt the password
        $postArray['password'] = bcrypt($postArray['password']);

        // Merge in the image if there is one
        $postArray = array_merge($postArray, $imageArray ?? []);

        // Remove the c_password from the array as this will not get inserted into the DB and isn't fillable on User
        unset($postArray['c_password']);

        /** @var User $user */
        $user = User::query()->create($postArray);

        try {
            $user->sendApiEmailVerificationNotification();
        } catch (Exception $e) {
            Log::error('Failed to notify staff member of new user: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'data' => [
                'token' => $this->createPassportToken($user),
                'user' => [
                    'uuid' => $user->uuid,
                    'name' => $user->name,
                    'email' => $user->email,
                    'avatar' => $user->avatar,
                    'is_verified' => $user->hasVerifiedEmail(),
                ],
            ],
        ]);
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
