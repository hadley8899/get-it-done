<?php

namespace App\Http\Controllers;

use App\Core\Services\Auth\UserSessionService;
use App\Core\Support\UserPreferences;
use App\Http\Requests\Auth\UpdatePreferencesRequest;
use App\Http\Resources\User\UserDetailsResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSettingsController extends Controller
{
    public function __construct(private readonly UserSessionService $sessions)
    {
    }

    /**
     * Saves the timezone and any preferences sent; others keep their current value.
     */
    public function updatePreferences(UpdatePreferencesRequest $request): UserDetailsResource
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        if (array_key_exists('timezone', $validated)) {
            $user->timezone = $validated['timezone'];
        }

        $preferenceKeys = array_keys(UserPreferences::defaults());
        $changes = array_intersect_key($validated, array_flip($preferenceKeys));

        if (isset($changes['done_words'])) {
            $changes['done_words'] = array_values(array_unique(array_map(
                fn (string $word): string => mb_strtolower(trim($word)),
                $changes['done_words']
            )));
        }

        $user->preferences = array_merge(UserPreferences::forUser($user), $changes);
        $user->save();

        return new UserDetailsResource($user);
    }

    public function sessions(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $currentId = $this->sessions->currentTokenId($user);

        $data = $this->sessions->activeSessions($user)->map(fn ($token): array => [
            'id' => (string) $token->id,
            // Assistant connections have no token name, so show the client's.
            'name' => $token->name ?: trim(($token->client?->name ?? 'Assistant') . ' (connected assistant)'),
            'created_at' => $token->created_at?->toIso8601String(),
            'expires_at' => $token->expires_at?->toIso8601String(),
            'is_current' => (string) $token->id === $currentId,
        ])->values();

        return response()->json(['data' => $data]);
    }

    public function revokeSession(Request $request, string $session): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->sessions->revoke($user, $session)) {
            return response()->json(['message' => 'That session was not found.'], 404);
        }

        return response()->json(['success' => true]);
    }

    public function revokeOtherSessions(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json(['revoked' => $this->sessions->revokeOthers($user)]);
    }
}
