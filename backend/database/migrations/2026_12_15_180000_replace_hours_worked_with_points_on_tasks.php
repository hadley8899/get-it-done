<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Hours worked was never used; tasks get a story-point estimate instead.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->unsignedTinyInteger('points')->nullable()->after('description');
        });

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn('hours_worked');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->integer('hours_worked')->default(0)->after('description');
        });

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn('points');
        });
    }
};
