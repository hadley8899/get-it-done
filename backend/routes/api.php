<?php

use App\Http\Controllers\UserSettingsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\TwoFactorController;
use App\Http\Controllers\BoardController;
use App\Http\Controllers\BoardListController;
use App\Http\Controllers\BoardTemplateController;
use App\Http\Controllers\BoardTemplateItemController;
use App\Http\Controllers\KnowledgebaseController;
use App\Http\Controllers\KnowledgebaseItemsController;
use App\Http\Controllers\TaskCommentController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\TaskAttachmentController;
use App\Http\Controllers\MyWorkController;
use App\Http\Controllers\ArchiveController;
use App\Http\Controllers\FeedbackController;
use App\Http\Controllers\LabelController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\TaskExtrasController;
use App\Http\Controllers\TaskSearchController;
use App\Http\Controllers\WorkspaceController;
use App\Http\Controllers\WorkspaceMembersController;
use App\Http\Middleware\EnsureResourceOwner;
use App\Http\Middleware\EnsurePasswordChanged;
use App\Http\Middleware\EnsureWorkspaceAccess;
use App\Http\Middleware\RejectConnectorTokens;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

Route::post('login', [AuthController::class, 'login'])->name('api.login');
Route::post('register', [AuthController::class, 'register'])->name('register');
Route::get('email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verificationapi.verify');

Route::prefix('user')->group(function () {
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
    Route::get('forgot-password/find/{token}', [AuthController::class, 'forgotPasswordFind']);
    Route::post('forgot-password/reset', [AuthController::class, 'resetForgottenPassword']);
});

// Details for workspace invite, Needs to be public
Route::get('workspace-members/details/{workspaceInvite:uuid}', [WorkspaceMembersController::class, 'details'])->name('workspace-members.details');

Route::middleware(['auth:api', RejectConnectorTokens::class])->group(function () {
    Route::prefix('user')->group(function () {
        Route::get('details', [AuthController::class, 'userDetails']);
        Route::post('change-password', [AuthController::class, 'changePassword']);
        Route::get('logout', [AuthController::class, 'logout']);
    });
});

Route::middleware(['auth:api', RejectConnectorTokens::class, EnsurePasswordChanged::class])->group(function () {
    Route::post('feedback', [FeedbackController::class, 'store'])->middleware('throttle:20,60,feedback');

    Route::prefix('user')->group(function () {
        Route::post('update', [AuthController::class, 'update']);
        Route::post('preferences', [UserSettingsController::class, 'updatePreferences']);
        Route::get('sessions', [UserSettingsController::class, 'sessions']);
        Route::post('sessions/revoke-others', [UserSettingsController::class, 'revokeOtherSessions']);
        Route::delete('sessions/{session}', [UserSettingsController::class, 'revokeSession']);
        Route::get('two-factor', [TwoFactorController::class, 'status']);
        Route::post('two-factor/setup', [TwoFactorController::class, 'begin']);
        Route::post('two-factor/confirm', [TwoFactorController::class, 'confirm']);
        Route::post('two-factor/disable', [TwoFactorController::class, 'disable']);
        Route::post('two-factor/recovery-codes', [TwoFactorController::class, 'regenerate']);
    });

    Route::prefix('boards')->middleware(EnsureWorkspaceAccess::class)->scopeBindings()->group(function () {
        Route::prefix('{workspace:uuid}')->group(function () {
            Route::get('', [BoardController::class, 'index'])->name('boards.index');
            Route::post('', [BoardController::class, 'store'])->name('boards.store');

            Route::prefix('{board:uuid}')->group(function () {
                Route::get('', [BoardController::class, 'show'])->name('boards.show');
                Route::put('', [BoardController::class, 'update'])->name('boards.update');
                Route::delete('', [BoardController::class, 'destroy'])->name('boards.destroy');
                Route::get('cover', [BoardController::class, 'cover'])->name('boards.cover');

                Route::get('boardLists', [BoardListController::class, 'listsForBoard'])->name('boards.lists');
                Route::get('boardListsNoTasks', [BoardListController::class, 'listsForBoardNoTasks'])->name('boards.lists.no-tasks');
                Route::post('boardLists', [BoardListController::class, 'store'])->name('boards.lists');
                Route::post('boardLists/reorder', [BoardListController::class, 'reorderLists'])->name('boards.lists');
                Route::post('boardLists/move-task', [BoardListController::class, 'moveTask'])->name('boards.lists.move');
                Route::get('boardLists/{boardList:uuid}/completed-tasks', [BoardListController::class, 'completedTasks'])->name('boards.lists.completed-tasks');
                Route::post('boardLists/{boardList:uuid}/reorder-tasks', [BoardListController::class, 'reorderTasks'])->name('boards.lists.reorder-tasks');
                Route::delete('boardLists/{boardList:uuid}', [BoardListController::class, 'destroy'])->name('boards.lists.destroy');
                Route::put('boardLists/{boardList:uuid}', [BoardListController::class, 'update'])->name('boards.lists.update');

                Route::post('{boardList:uuid}/tasks', [TaskController::class, 'store'])->name('boards.lists.tasks.store');

                Route::post('archive', [ArchiveController::class, 'board'])->name('boards.archive');
                Route::get('archived-tasks', [ArchiveController::class, 'boardTasks'])->name('boards.archived-tasks');
                Route::post('boardLists/{boardList:uuid}/archive-tasks', [ArchiveController::class, 'column'])->name('boards.lists.archive-tasks');
            });
        });
    });

    Route::prefix('board-templates')->group(function () {
        Route::get('', [BoardTemplateController::class, 'index'])->name('board-templates.index');
        Route::post('', [BoardTemplateController::class, 'store'])->name('board-templates.store');
        Route::middleware(EnsureResourceOwner::class . ':boardTemplate')->scopeBindings()->group(function () {
            Route::get('{boardTemplate:uuid}', [BoardTemplateController::class, 'show'])->name('board-templates.show');
            Route::put('{boardTemplate:uuid}', [BoardTemplateController::class, 'update'])->name('board-templates.update');
            Route::delete('{boardTemplate:uuid}', [BoardTemplateController::class, 'destroy'])->name('board-templates.destroy');

            Route::prefix('items/{boardTemplate:uuid}')->group(function () {
                Route::get('', [BoardTemplateItemController::class, 'index'])->name('board-templates.items.index');
                Route::post('reorder', [BoardTemplateItemController::class, 'reorder'])->name('board-templates.items.reorder');
                Route::get('{boardTemplateItem:uuid}', [BoardTemplateItemController::class, 'show'])->name('board-templates.items.show');
                Route::post('', [BoardTemplateItemController::class, 'store'])->name('board-templates.items.store');
                Route::put('{boardTemplateItem:uuid}', [BoardTemplateItemController::class, 'update'])->name('board-templates.items.update');
                Route::delete('{boardTemplateItem:uuid}', [BoardTemplateItemController::class, 'destroy'])->name('board-templates.items.destroy');
            });
        });
    });

    Route::prefix('workspaces')->group(function () {
        Route::get('', [WorkspaceController::class, 'index'])->name('workspaces.index');
        Route::post('', [WorkspaceController::class, 'store'])->name('workspaces.store');
        Route::middleware(EnsureWorkspaceAccess::class)->group(function () {
            Route::get('{workspace:uuid}', [WorkspaceController::class, 'show'])->name('workspaces.show');
            Route::get('{workspace:uuid}/members', [WorkspaceMembersController::class, 'index'])->name('workspace-members.index');
        });
        Route::middleware(EnsureResourceOwner::class . ':workspace')->group(function () {
            Route::put('{workspace:uuid}', [WorkspaceController::class, 'update'])->name('workspaces.update');
            Route::delete('{workspace:uuid}', [WorkspaceController::class, 'destroy'])->name('workspaces.destroy');
        });
    });

    Route::get('my-work', MyWorkController::class)->name('my-work');
    Route::get('search', [TaskSearchController::class, 'search'])->name('search');
    Route::get('calendar', [TaskSearchController::class, 'calendar'])->name('calendar');
    Route::post('task-archive', [ArchiveController::class, 'bulk'])->name('tasks.bulk-archive');
    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('notifications/read/{notification?}', [NotificationController::class, 'read'])->name('notifications.read');

    Route::prefix('workspaces/{workspace:uuid}/labels')->middleware(EnsureWorkspaceAccess::class)->group(function () {
        Route::get('', [LabelController::class, 'index'])->name('labels.index');
        Route::post('', [LabelController::class, 'store'])->name('labels.store');
        Route::put('{label}', [LabelController::class, 'update'])->whereUuid('label')->name('labels.update');
        Route::delete('{label}', [LabelController::class, 'destroy'])->whereUuid('label')->name('labels.destroy');
    });

    Route::prefix('tasks/{task:uuid}')->middleware(EnsureWorkspaceAccess::class)->scopeBindings()->group(function () {
        Route::get('', [TaskController::class, 'show'])->name('tasks.show');
        Route::put('', [TaskController::class, 'update'])->name('tasks.update');
        Route::delete('', [TaskController::class, 'destroy'])->name('tasks.destroy');

        Route::put('labels', [TaskExtrasController::class, 'setLabels'])->name('tasks.labels');
        Route::post('checklist', [TaskExtrasController::class, 'addChecklistItem'])->name('tasks.checklist.store');
        Route::put('checklist/{item}', [TaskExtrasController::class, 'updateChecklistItem'])->whereUuid('item')->name('tasks.checklist.update');
        Route::delete('checklist/{item}', [TaskExtrasController::class, 'removeChecklistItem'])->whereUuid('item')->name('tasks.checklist.destroy');
        Route::post('links', [TaskExtrasController::class, 'addLink'])->name('tasks.links.store');
        Route::delete('links/{link}', [TaskExtrasController::class, 'removeLink'])->whereUuid('link')->name('tasks.links.destroy');
        Route::get('activity', [TaskExtrasController::class, 'activity'])->name('tasks.activity');
        Route::post('archive', [TaskExtrasController::class, 'archive'])->name('tasks.archive');

        Route::prefix('comments')->group(function () {
            Route::get('', [TaskCommentController::class, 'index'])->name('tasks.comments');
            Route::post('', [TaskCommentController::class, 'store'])->name('tasks.comments.store');
            Route::put('{taskComment:uuid}', [TaskCommentController::class, 'update'])->name('tasks.comments.update');
            Route::delete('{taskComment:uuid}', [TaskCommentController::class, 'destroy'])->name('tasks.comments.destroy');
        });

        Route::prefix('attachments')->group(function () {
            Route::post('', [TaskAttachmentController::class, 'store'])->name('tasks.attachments.store');
            Route::get('{taskAttachment:uuid}/content', [TaskAttachmentController::class, 'content'])->name('tasks.attachments.content');
            Route::delete('{taskAttachment:uuid}', [TaskAttachmentController::class, 'destroy'])->name('tasks.attachments.destroy');
        });
    });

    Route::prefix('workspace-members')->group(function () {
        Route::get('invites-for-user', [WorkspaceMembersController::class, 'invitesForUser'])->name('workspace-members.invites-for-user');
        Route::post('accept-invite', [WorkspaceMembersController::class, 'acceptInvite'])->name('workspace-members.accept-invite');
        Route::post('reject-invite', [WorkspaceMembersController::class, 'rejectInvite'])->name('workspace-members.reject-invite');
        Route::delete('remove-member/{workspaceMember:uuid}', [WorkspaceMembersController::class, 'removeMember'])->name('workspace-members.remove-member');

        Route::post('invite', [WorkspaceMembersController::class, 'invite'])->name('workspace-members.invite');
    });

    Route::prefix('knowledgebase/{workspace:uuid}')->middleware(EnsureWorkspaceAccess::class)->scopeBindings()->group(function () {
        Route::prefix('categories')->group(function () {
            Route::get('', [KnowledgebaseController::class, 'categories'])->name('knowledgebase.categories');
            Route::get('{knowledgebaseCategory:uuid}', [KnowledgebaseController::class, 'category'])->name('knowledgebase.category');
            Route::put('{knowledgebaseCategory:uuid}', [KnowledgebaseController::class, 'updateCategory'])->name('knowledgebase.category.update');
            Route::post('', [KnowledgebaseController::class, 'storeCategory'])->name('knowledgebase.category.store');
            Route::get('{knowledgebaseCategory:uuid}/children', [KnowledgebaseController::class, 'categoryChildren'])->name('knowledgebase.categories.children');
            Route::delete('{knowledgebaseCategory:uuid}', [KnowledgebaseController::class, 'destroyCategory'])->name('knowledgebase.category.destroy');
        });

        Route::prefix('{knowledgebaseCategory:uuid}/knowledgebases')->group(function () {
            Route::get('', [KnowledgebaseController::class, 'knowledgebases'])->name('knowledgebase.knowledgebases');
            Route::get('{knowledgebase:uuid}', [KnowledgebaseController::class, 'knowledgebase'])->name('knowledgebase.knowledgebase');
            Route::post('', [KnowledgebaseController::class, 'storeKnowledgebase'])->name('knowledgebase.knowledgebase.store');
            Route::put('{knowledgebase:uuid}', [KnowledgebaseController::class, 'updateKnowledgebase'])->name('knowledgebase.knowledgebase.update');
            Route::delete('{knowledgebase:uuid}', [KnowledgebaseController::class, 'destroyKnowledgebase'])->name('knowledgebase.knowledgebase.destroy');

            Route::prefix('{knowledgebase:uuid}/items')->group(function () {
                Route::get('', [KnowledgebaseItemsController::class, 'items'])->name('knowledgebase.items');
                Route::get('{knowledgebaseItem:uuid}', [KnowledgebaseItemsController::class, 'item'])->name('knowledgebase.item');
                Route::post('', [KnowledgebaseItemsController::class, 'storeItem'])->name('knowledgebase.item.store');
                Route::put('{knowledgebaseItem:uuid}', [KnowledgebaseItemsController::class, 'updateItem'])->name('knowledgebase.item.update');
                Route::delete('{knowledgebaseItem:uuid}', [KnowledgebaseItemsController::class, 'destroyItem'])->name('knowledgebase.item.destroy');
            });
        });
    });
});
