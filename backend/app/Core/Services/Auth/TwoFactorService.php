<?php

namespace App\Core\Services\Auth;

use App\Models\User;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use PragmaRX\Google2FA\Google2FA;

class TwoFactorService
{
    public function __construct(private Google2FA $totp, private UserSessionService $sessions)
    {
    }

    public function begin(User $authenticated, #[\SensitiveParameter] string $password): array
    {
        return DB::transaction(function () use ($authenticated, $password) {
            $user = $this->lockAccount($authenticated, $password);
            abort_if($user->two_factor_confirmed_at !== null, 409, 'Two-factor authentication is already enabled.');

            $secret = $this->totp->generateSecretKey();
            $uri = $this->totp->getQRCodeUrl(config('app.name'), $user->email, $secret);
            $writer = new Writer(new ImageRenderer(new RendererStyle(256, 4), new SvgImageBackEnd()));
            $user->forceFill(['two_factor_secret' => $secret])->saveOrFail();

            return ['secret' => $secret, 'qr_code' => 'data:image/svg+xml;base64,'.base64_encode($writer->writeString($uri))];
        });
    }

    public function confirm(User $authenticated, #[\SensitiveParameter] string $password, #[\SensitiveParameter] string $code): array
    {
        return DB::transaction(function () use ($authenticated, $password, $code) {
            $user = $this->lockAccount($authenticated, $password);
            abort_if($user->two_factor_confirmed_at !== null || !$user->two_factor_secret, 409, 'Start a new two-factor setup first.');
            $this->verify($user, $code, false);
            $user->forceFill(['two_factor_confirmed_at' => now()]);
            $codes = $this->replaceRecoveryCodes($user);
            $this->sessions->revokeOthers($authenticated);

            return $codes;
        });
    }

    public function disable(User $authenticated, #[\SensitiveParameter] string $password, #[\SensitiveParameter] string $code): void
    {
        DB::transaction(function () use ($authenticated, $password, $code) {
            $user = $this->lockAccount($authenticated, $password);
            abort_unless($user->two_factor_confirmed_at, 409, 'Two-factor authentication is disabled.');
            $this->verify($user, $code);
            $user->forceFill([
                'two_factor_secret' => null,
                'two_factor_confirmed_at' => null,
                'two_factor_last_used_step' => null,
                'two_factor_recovery_codes' => null,
            ])->saveOrFail();
            $this->sessions->revokeOthers($authenticated);
        });
    }

    public function regenerate(User $authenticated, #[\SensitiveParameter] string $password, #[\SensitiveParameter] string $code): array
    {
        return DB::transaction(function () use ($authenticated, $password, $code) {
            $user = $this->lockAccount($authenticated, $password);
            abort_unless($user->two_factor_confirmed_at, 409, 'Two-factor authentication is disabled.');
            $this->verify($user, $code);

            return $this->replaceRecoveryCodes($user);
        });
    }

    /** The caller must hold the user's row lock so a code can only be used once. */
    public function verify(User $user, #[\SensitiveParameter] string $code, bool $allowRecovery = true): void
    {
        $key = 'two-factor:'.$user->id;
        abort_if(RateLimiter::tooManyAttempts($key, 5), 429, 'Too many verification attempts. Try again in a minute.');
        RateLimiter::hit($key, 60);

        if (preg_match('/^\d{6}$/D', $code)) {
            $step = $this->totp->verifyKeyNewer($user->two_factor_secret, $code, $user->two_factor_last_used_step ?? 0, 1);
            if ($step !== false) {
                $user->forceFill(['two_factor_last_used_step' => $step])->saveOrFail();
                RateLimiter::clear($key);
                return;
            }
        } elseif ($allowRecovery) {
            $codes = $user->two_factor_recovery_codes ?? [];
            $index = array_search(hash('sha256', strtolower($code)), $codes, true);
            if ($index !== false) {
                unset($codes[$index]);
                $user->forceFill(['two_factor_recovery_codes' => array_values($codes)])->saveOrFail();
                RateLimiter::clear($key);
                return;
            }
        }

        throw ValidationException::withMessages(['code' => 'Invalid or already used verification code.']);
    }

    private function lockAccount(User $authenticated, #[\SensitiveParameter] string $password): User
    {
        $user = User::query()->lockForUpdate()->findOrFail($authenticated->id);
        $key = 'two-factor-password:'.$user->id;
        abort_if(RateLimiter::tooManyAttempts($key, 5), 429, 'Too many password attempts. Try again in a minute.');
        if (!Hash::check($password, $user->password)) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['current_password' => 'The current password is incorrect.']);
        }
        RateLimiter::clear($key);
        abort_if($user->must_change_password, 403, 'Change your temporary password first.');

        return $user;
    }

    private function replaceRecoveryCodes(User $user): array
    {
        $codes = [];
        for ($i = 0; $i < 8; $i++) {
            $codes[] = bin2hex(random_bytes(16));
        }
        $user->forceFill(['two_factor_recovery_codes' => array_map(fn ($code) => hash('sha256', $code), $codes)])->saveOrFail();

        return $codes;
    }
}
