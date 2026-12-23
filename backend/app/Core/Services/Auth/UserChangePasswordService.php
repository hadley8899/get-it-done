<?php

namespace App\Core\Services\Auth;

use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Models\User;
use App\Notifications\PasswordChanged;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class UserChangePasswordService
{
    /**
     * Updates the users password
     *
     * @param ChangePasswordRequest $request
     * @return JsonResponse
     * @throws ValidationException
     */
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $user = DB::transaction(function () use ($request): ?User {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            if (!Hash::check($request->validated('current_password'), $user->password)) {
                throw ValidationException::withMessages(['current_password' => 'The current password is incorrect']);
            }

            $forcedChange = $user->must_change_password;
            $user->forceFill([
                'password' => Hash::make($request->validated('new_password')),
                'must_change_password' => false,
            ])->saveOrFail();

            if ($forcedChange) {
                app(UserSessionService::class)->revokeAll($user);

                return null;
            }

            return $user;
        });

        $user?->notify(new PasswordChanged());

        return response()->json(['success' => true]);
    }
}
