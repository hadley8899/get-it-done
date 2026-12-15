<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * When a task arrived in its current column, so finished columns can hide old work.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->timestamp('list_entered_at')->nullable()->after('board_list_id');
            $table->index(['board_list_id', 'list_entered_at']);
        });

        // Best guess for existing tasks: the last time they changed.
        DB::table('tasks')->update(['list_entered_at' => DB::raw('COALESCE(updated_at, created_at)')]);
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex(['board_list_id', 'list_entered_at']);
            $table->dropColumn('list_entered_at');
        });
    }
};
