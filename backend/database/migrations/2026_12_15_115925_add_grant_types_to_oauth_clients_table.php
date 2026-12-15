<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Without a grant_types column Passport 13 infers the grants, and treats every first-party
 * confidential client as allowing client_credentials. Its token guard then rejects user tokens
 * whose user id equals the client id, so that user could never stay signed in.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasColumn('oauth_clients', 'grant_types')) {
            return;
        }

        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->text('grant_types')->nullable()->after('redirect');
            // Passport stops writing these legacy flags once grant_types exists.
            $table->boolean('personal_access_client')->default(false)->change();
            $table->boolean('password_client')->default(false)->change();
        });

        DB::table('oauth_clients')->where('personal_access_client', true)
            ->update(['grant_types' => json_encode(['personal_access'])]);

        DB::table('oauth_clients')->where('password_client', true)->where('personal_access_client', false)
            ->update(['grant_types' => json_encode(['password', 'refresh_token'])]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('oauth_clients', function (Blueprint $table) {
            $table->dropColumn('grant_types');
            $table->boolean('personal_access_client')->default(null)->change();
            $table->boolean('password_client')->default(null)->change();
        });
    }
};
