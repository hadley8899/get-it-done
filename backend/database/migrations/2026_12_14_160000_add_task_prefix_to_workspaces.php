<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->string('task_prefix', 10)->default('TASK');
        });

        DB::table('workspaces')->select('id', 'name')->chunkById(200, function ($workspaces) {
            foreach ($workspaces as $workspace) {
                $prefix = substr(preg_replace('/[^A-Z0-9]/', '', strtoupper(Str::ascii($workspace->name))), 0, 10);
                DB::table('workspaces')->where('id', $workspace->id)->update(['task_prefix' => $prefix ?: 'TASK']);
            }
        });
    }

    public function down(): void
    {
        Schema::table('workspaces', function (Blueprint $table) {
            $table->dropColumn('task_prefix');
        });
    }
};
