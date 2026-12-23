<?php

namespace Tests\Feature\Mcp;

use App\Core\Services\Auth\UserSessionService;
use App\Mcp\Servers\GetItDoneServer;
use App\Mcp\Tools;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\User;
use App\Models\Workspace;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use PragmaRX\Google2FA\Google2FA;
use Tests\Feature\Api\ApiTestCase;

class McpConnectorTest extends ApiTestCase
{
    public function test_a_user_can_create_move_update_and_comment_on_a_task(): void
    {
        [$user, $board, $todo, $done] = $this->boardFor(User::factory()->create());
        $server = GetItDoneServer::actingAs($user, 'api');

        $server->tool(Tools\CreateTask::class, [
            'board' => $board->uuid, 'list' => $todo->uuid, 'name' => 'Write docs', 'assignee' => 'me', 'points' => 3, 'priority' => 'high',
        ])->assertOk()->assertSee('Write docs');

        $task = Task::query()->sole();
        $this->assertSame($user->id, $task->assigned_to);

        $server->tool(Tools\UpdateTask::class, ['task' => $task->reference(), 'description' => 'Short and clear', 'priority' => 'urgent'])->assertOk();
        $server->tool(Tools\MoveTask::class, ['task' => $task->uuid, 'list' => $done->uuid])->assertOk();
        $server->tool(Tools\AddComment::class, ['task' => $task->uuid, 'comment' => 'Finished'])->assertOk();

        $task->refresh();
        $this->assertSame(['Write docs', 'Short and clear', 3, $user->id, $done->id], [
            $task->name, $task->description, (int) $task->points, $task->assigned_to, $task->board_list_id,
        ]);
        $this->assertSame('Finished', TaskComment::query()->sole()->comment);
        $this->assertSame('urgent', $task->priority);

        $server->tool(Tools\GetTask::class, ['task' => $task->reference()])->assertOk()->assertSee('Short and clear');
        $server->tool(Tools\GetBoard::class, ['board' => $board->uuid])->assertOk()->assertSee('Write docs');
        $server->tool(Tools\ListWorkspaces::class)->assertOk()->assertSee($board->workspace->uuid);
    }

    public function test_tools_cannot_reach_another_users_workspace(): void
    {
        [, $board, $todo] = $this->boardFor(User::factory()->create());
        $task = Task::query()->create(['board_list_id' => $todo->id, 'user_id' => $board->user_id, 'name' => 'Secret plan', 'position' => 1]);
        $server = GetItDoneServer::actingAs(User::factory()->create(), 'api');

        foreach ([
            [Tools\ListBoards::class, ['workspace' => $board->workspace->uuid]],
            [Tools\ListMembers::class, ['workspace' => $board->workspace->uuid]],
            [Tools\SearchKnowledgebase::class, ['workspace' => $board->workspace->uuid]],
            [Tools\GetBoard::class, ['board' => $board->uuid]],
            [Tools\GetTask::class, ['task' => $task->reference()]],
            [Tools\CreateTask::class, ['board' => $board->uuid, 'list' => $todo->uuid, 'name' => 'x']],
            [Tools\UpdateTask::class, ['task' => $task->uuid, 'name' => 'x']],
            [Tools\MoveTask::class, ['task' => $task->uuid, 'list' => $todo->uuid]],
            [Tools\AddComment::class, ['task' => $task->uuid, 'comment' => 'x']],
        ] as [$tool, $arguments]) {
            $server->tool($tool, $arguments)->assertSee('was not found')->assertDontSee('Secret plan');
        }

        $this->assertSame('Secret plan', $task->fresh()->name);
        $this->assertSame(1, Task::query()->count());
        $this->assertSame(0, TaskComment::query()->count());
    }

    public function test_assistant_tokens_cannot_use_the_rest_api(): void
    {
        $user = User::factory()->create();
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Assistant', ['https://claude.ai/cb'], false);

        Passport::actingAs($user, ['mcp:use'], 'api', $client);
        $this->getJson('/workspaces')->assertForbidden();

        // Asking for no scope must not be a way round it.
        Passport::actingAs($user, [], 'api', $client);
        $this->getJson('/workspaces')->assertForbidden();
    }

    public function test_registration_only_allows_listed_redirect_addresses(): void
    {
        $this->postJson('/oauth/register', ['client_name' => 'Bad', 'redirect_uris' => ['https://evil.example/cb']])
            ->assertStatus(400);
        $this->postJson('/oauth/register', ['client_name' => 'Claude', 'redirect_uris' => ['https://claude.ai/api/mcp/auth_callback']])
            ->assertCreated();
    }

    public function test_an_unauthenticated_request_points_to_the_sign_in_metadata(): void
    {
        // No Accept header, as some clients send.
        $response = $this->post('/mcp');

        $response->assertUnauthorized();
        $this->assertStringContainsString('oauth-protected-resource/mcp', (string) $response->headers->get('WWW-Authenticate'));
    }

    public function test_the_approval_page_sends_a_signed_out_visitor_to_sign_in(): void
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Assistant', ['https://claude.ai/cb'], false);

        $this->get('/oauth/authorize?' . http_build_query([
            'response_type' => 'code',
            'client_id' => $client->getKey(),
            'redirect_uri' => 'https://claude.ai/cb',
            'scope' => 'mcp:use',
            'code_challenge' => str_repeat('a', 43),
            'code_challenge_method' => 'S256',
        ]))->assertRedirect(route('login'));
    }

    public function test_connector_sign_in_requires_the_two_factor_code(): void
    {
        $totp = app(Google2FA::class);
        $user = User::factory()->create();
        $user->forceFill(['two_factor_secret' => $totp->generateSecretKey(), 'two_factor_confirmed_at' => now()])->save();
        $credentials = ['email' => $user->email, 'password' => 'password'];

        $this->post('/oauth/login', $credentials)->assertSessionHasErrors('code');
        $this->assertGuest('web');
        $this->post('/oauth/login', [...$credentials, 'code' => 'not-a-code'])->assertSessionHasErrors('code');
        $this->assertGuest('web');

        $this->post('/oauth/login', [...$credentials, 'code' => $totp->getCurrentOtp($user->two_factor_secret)])
            ->assertSessionHasNoErrors();
        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_a_temporary_password_cannot_connect_or_use_an_assistant(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['must_change_password' => true])->save();

        $this->post('/oauth/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest('web');

        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Assistant', ['https://claude.ai/cb'], false);
        Passport::actingAs($user, ['mcp:use'], 'api', $client);
        $this->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list'])->assertForbidden();
    }

    public function test_a_browser_session_ends_when_the_password_changes(): void
    {
        $user = User::factory()->create();
        $this->post('/oauth/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasNoErrors();
        $user->forceFill(['password' => bcrypt('something-else-entirely')])->save();

        $this->get('/oauth/authorize')->assertRedirect(route('login'));
        $this->assertGuest('web');
    }

    public function test_replacing_the_password_revokes_refresh_tokens_too(): void
    {
        $user = User::factory()->create();
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Assistant', ['https://claude.ai/cb'], false);
        $token = Passport::token()->newQuery()->forceCreate([
            'id' => 'access-1', 'user_id' => $user->id, 'client_id' => $client->getKey(), 'scopes' => ['mcp:use'],
            'revoked' => false, 'expires_at' => now()->subDay(),
        ]);
        $refresh = Passport::refreshToken()->newQuery()->forceCreate([
            'id' => 'refresh-1', 'access_token_id' => $token->id, 'revoked' => false, 'expires_at' => now()->addWeek(),
        ]);

        app(UserSessionService::class)->revokeAll($user);

        $this->assertTrue((bool) $refresh->fresh()->revoked);
    }

    public function test_my_work_is_paged_and_can_be_limited_to_a_workspace(): void
    {
        [$user, , $todo] = $this->boardFor(User::factory()->create());
        [, $other, $otherTodo] = $this->boardFor($user);
        foreach (range(1, 31) as $number) {
            Task::query()->create(['board_list_id' => $todo->id, 'user_id' => $user->id, 'assigned_to' => $user->id, 'name' => "Task {$number}.", 'position' => $number]);
        }
        Task::query()->create(['board_list_id' => $otherTodo->id, 'user_id' => $user->id, 'assigned_to' => $user->id, 'name' => 'Elsewhere', 'position' => 1]);
        $server = GetItDoneServer::actingAs($user, 'api');

        $server->tool(Tools\MyWork::class)->assertOk()->assertSee(['"total":32', '"has_more":true'])->assertDontSee('"Task 1."');
        $server->tool(Tools\MyWork::class, ['page' => 2])->assertSee(['"Task 1."', '"has_more":false']);
        $server->tool(Tools\MyWork::class, ['workspace' => $other->workspace->uuid])->assertSee(['"total":1', 'Elsewhere']);

        GetItDoneServer::actingAs(User::factory()->create(), 'api')
            ->tool(Tools\MyWork::class, ['workspace' => $other->workspace->uuid])
            ->assertSee('was not found')->assertDontSee('Elsewhere');
    }

    public function test_tools_for_dates_labels_checklists_links_search_and_archive(): void
    {
        [$user, , $todo] = $this->boardFor(User::factory()->create());
        $task = Task::query()->create(['board_list_id' => $todo->id, 'user_id' => $user->id, 'assigned_to' => $user->id, 'name' => 'Ship widget', 'position' => 1]);
        $other = Task::query()->create(['board_list_id' => $todo->id, 'user_id' => $user->id, 'name' => 'Sign off', 'position' => 2]);
        $workspace = $todo->board->workspace;
        \App\Models\Label::query()->create(['workspace_id' => $workspace->id, 'name' => 'bug', 'color' => '#e5484d']);
        $server = GetItDoneServer::actingAs($user, 'api');
        $id = $task->uuid;

        $server->tool(Tools\UpdateTask::class, ['task' => $id, 'due_date' => '2020-01-02', 'repeats' => 'weekly', 'labels' => ['bug']])
            ->assertOk()->assertSee(['2020-01-02', 'weekly', 'bug']);
        $server->tool(Tools\UpdateTask::class, ['task' => $id, 'labels' => ['nope']])->assertSee('Unknown label');
        $server->tool(Tools\ListLabels::class, ['workspace' => $workspace->uuid])->assertSee('bug');
        $server->tool(Tools\MyWork::class, ['overdue' => true])->assertSee('"total":1');
        $server->tool(Tools\SetChecklistItem::class, ['task' => $id, 'text' => 'Write notes'])->assertOk();
        $server->tool(Tools\LinkTasks::class, ['task' => $id, 'other' => $other->uuid, 'type' => 'blocked_by'])->assertOk();
        $server->tool(Tools\GetTask::class, ['task' => $id])->assertSee(['Write notes', 'blocked_by', 'Sign off']);
        $server->tool(Tools\SearchTasks::class, ['query' => 'widget'])->assertSee('Ship widget');
        $server->tool(Tools\ArchiveTask::class, ['task' => $id, 'archived' => true])->assertOk();
        $server->tool(Tools\SearchTasks::class, ['query' => 'widget'])->assertDontSee('Ship widget');

        $outsider = GetItDoneServer::actingAs(User::factory()->create(), 'api');
        $outsider->tool(Tools\ArchiveTask::class, ['task' => $id, 'archived' => false])->assertSee('was not found');
        $outsider->tool(Tools\SetChecklistItem::class, ['task' => $id, 'text' => 'x'])->assertSee('was not found');
        $outsider->tool(Tools\LinkTasks::class, ['task' => $id, 'other' => $other->uuid, 'type' => 'related'])->assertSee('was not found');
        $outsider->tool(Tools\ListLabels::class, ['workspace' => $workspace->uuid])->assertDontSee('bug');
        $outsider->tool(Tools\SearchTasks::class, ['archived' => true])->assertDontSee('Ship widget');
    }

    /**
     * @return array{User, Board, BoardList, BoardList}
     */
    private function boardFor(User $user): array
    {
        $workspace = Workspace::query()->create(['user_id' => $user->id, 'name' => 'Acme']);
        $board = Board::query()->create(['workspace_id' => $workspace->id, 'user_id' => $user->id, 'name' => 'Roadmap']);
        $todo = BoardList::query()->create(['board_id' => $board->id, 'name' => 'To do', 'position' => 1]);
        $done = BoardList::query()->create(['board_id' => $board->id, 'name' => 'Done', 'position' => 2]);

        return [$user, $board, $todo, $done];
    }
}
