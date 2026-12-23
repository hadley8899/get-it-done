<?php

namespace App\Providers;

use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;
use Laravel\Passport\Passport;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * The model to policy mappings for the application.
     *
     * @var array<class-string, class-string>
     */
    protected $policies = [
        // 'App\Models\Model' => 'App\Policies\ModelPolicy',
    ];

    /**
     * Register any authentication / authorization services.
     *
     * @return void
     */
    public function boot()
    {
        $this->registerPolicies();

        // Keep Passport client IDs compatible with existing legacy oauth tables.
        Passport::$clientUuids = false;

        // The approval page shown when an AI assistant connects over OAuth.
        Passport::authorizationView(fn (array $parameters) => response()
            ->view('mcp.authorize', $parameters)
            ->header('X-Frame-Options', 'DENY'));

        // Only affects OAuth clients (the assistants). Web app sign-ins are personal access tokens.
        Passport::tokensExpireIn(now()->addDay());
        Passport::refreshTokensExpireIn(now()->addDays(30));

        // Implicitly grant "Super Admin" role all permissions
        // This works in the app by using gate-related functions like auth()->user->can() and @can()
        Gate::before(static function ($user) {
            return $user->hasRole('Super Admin') ? true : null;
        });
    }
}
