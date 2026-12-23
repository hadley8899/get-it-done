<?php

namespace App\Core\Services\Auth;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Laravel\Passport\Passport;
use Laravel\Passport\Token;

/**
 * The signed-in devices of a user, which are their unrevoked Passport access tokens.
 */
class UserSessionService
{
    public const LIST_LIMIT = 50;

    /**
     * Name for a new token, so the sessions list can say which browser it belongs to.
     */
    public static function tokenName(?string $userAgent): string
    {
        $userAgent = trim((string) $userAgent);

        return $userAgent === '' ? 'Unknown device' : Str::limit($userAgent, 250, '');
    }

    /**
     * @return Collection<int, Token>
     */
    public function activeSessions(User $user): Collection
    {
        return $this->activeTokens($user)
            ->latest('created_at')
            ->limit(self::LIST_LIMIT)
            ->get();
    }

    public function currentTokenId(User $user): ?string
    {
        $token = $user->token();

        if ($token === null) {
            return null;
        }

        $id = $token->oauth_access_token_id ?? $token->id ?? null;

        return $id === null ? null : (string) $id;
    }

    public function revoke(User $user, string $tokenId): bool
    {
        return $this->revokeTokens($this->activeTokens($user)->whereKey($tokenId)) > 0;
    }

    /**
     * Revokes every session except the one making the request.
     */
    public function revokeOthers(User $user): int
    {
        $currentId = $this->currentTokenId($user);

        return $this->revokeTokens($this->activeTokens($user)
            ->when($currentId !== null, fn ($query) => $query->whereKeyNot($currentId)));
    }

    /**
     * Ends every session and connected assistant, for when the password is replaced.
     */
    public function revokeAll(User $user): int
    {
        return $this->revokeTokens($user->tokens());
    }

    /**
     * Revoking a connected assistant must also revoke its refresh token, or it just asks for a new one.
     *
     * @param  Builder<Token>|HasMany<Token, User>  $tokens
     */
    private function revokeTokens($tokens): int
    {
        $ids = $tokens->pluck('id');

        Passport::refreshToken()->newQuery()->whereIn('access_token_id', $ids)->update(['revoked' => true]);

        return Passport::token()->newQuery()->whereIn('id', $ids)->update(['revoked' => true]);
    }

    /**
     * Sessions that can still be used: an unexpired token, or an expired one that can be refreshed.
     *
     * @return HasMany<Token, User>
     */
    private function activeTokens(User $user)
    {
        return $user->tokens()
            ->where('revoked', false)
            ->where(fn ($query) => $query
                ->whereNull('expires_at')
                ->orWhere('expires_at', '>', now())
                ->orWhereIn('id', Passport::refreshToken()->newQuery()
                    ->select('access_token_id')
                    ->where('revoked', false)
                    ->where('expires_at', '>', now())));
    }
}
