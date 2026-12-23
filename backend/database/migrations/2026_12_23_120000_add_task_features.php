<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Due dates, archiving, recurrence, labels, checklists, task links, history and notifications.
 * Only adds columns and tables; existing rows are not changed.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->date('due_date')->nullable()->after('priority')->index();
            $table->string('recurrence', 20)->nullable()->after('due_date');
            $table->timestamp('archived_at')->nullable()->index();
        });

        Schema::table('boards', function (Blueprint $table) {
            $table->timestamp('archived_at')->nullable();
        });

        Schema::create('labels', function (Blueprint $table) {
            $table->id();
            $table->uuid()->unique();
            $table->unsignedBigInteger('workspace_id')->index();
            $table->string('name', 40);
            $table->string('color', 7);
            $table->timestamps();
            $table->unique(['workspace_id', 'name']);
        });

        Schema::create('label_task', function (Blueprint $table) {
            $table->unsignedBigInteger('label_id');
            $table->unsignedBigInteger('task_id')->index();
            $table->primary(['label_id', 'task_id']);
        });

        Schema::create('checklist_items', function (Blueprint $table) {
            $table->id();
            $table->uuid()->unique();
            $table->unsignedBigInteger('task_id')->index();
            $table->string('text');
            $table->boolean('is_done')->default(false);
            $table->unsignedInteger('position');
            $table->timestamps();
        });

        Schema::create('task_links', function (Blueprint $table) {
            $table->id();
            $table->uuid()->unique();
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('linked_task_id')->index();
            $table->string('type', 20);
            $table->timestamps();
            $table->unique(['task_id', 'linked_task_id']);
        });

        Schema::create('task_activities', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('task_id')->index();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('action', 40);
            $table->json('details')->nullable();
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('type');
            $table->morphs('notifiable');
            $table->text('data');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['notifications', 'task_activities', 'task_links', 'checklist_items', 'label_task', 'labels'] as $name) {
            Schema::dropIfExists($name);
        }

        Schema::table('boards', fn (Blueprint $table) => $table->dropColumn('archived_at'));
        Schema::table('tasks', fn (Blueprint $table) => $table->dropColumn(['due_date', 'recurrence', 'archived_at']));
    }
};
