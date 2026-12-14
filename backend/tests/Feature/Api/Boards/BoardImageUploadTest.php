<?php

namespace Tests\Feature\Api\Boards;

use App\Models\Board;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Passport\Passport;
use Tests\Feature\Api\ApiTestCase;

class BoardImageUploadTest extends ApiTestCase
{
    public function test_store_keeps_board_cover_on_private_disk_and_serves_it_to_workspace_members(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        Passport::actingAs($user);

        $workspace = Workspace::factory()->create(['user_id' => $user->id]);

        $response = $this->post("/boards/{$workspace->uuid}", [
            'name' => 'Board With Image',
            'description' => 'Image test board',
            'image' => UploadedFile::fake()->image('board-image.png', 300, 300),
        ], ['Accept' => 'application/json']);

        $response
            ->assertStatus(201)
            ->assertJsonPath('name', 'Board With Image')
            ->assertJsonPath('image', null)
            ->assertJsonPath('has_cover', true);

        $board = $workspace->boards()->firstOrFail();
        $this->assertStringStartsWith('board-images/', $board->image);
        Storage::disk('local')->assertExists($board->image);

        $path = "/boards/{$workspace->uuid}/{$board->uuid}/cover";
        $member = User::factory()->create();
        $workspace->members()->create(['user_id' => $member->id]);
        Passport::actingAs($member);
        $this->get($path)->assertOk()->assertHeader('Content-Type', 'image/png');

        Passport::actingAs(User::factory()->create());
        $this->getJson($path)->assertNotFound();
    }

    public function test_store_without_image_uses_default_public_image_path(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);

        $workspace = Workspace::factory()->create(['user_id' => $user->id]);

        $response = $this->postJson("/boards/{$workspace->uuid}", [
            'name' => 'Board Without Image',
            'description' => 'No image',
        ]);

        $response
            ->assertStatus(201)
            ->assertJsonPath('image', 'img/default-board-image.png');

        $this->assertDatabaseHas('boards', [
            'workspace_id' => $workspace->id,
            'name' => 'Board Without Image',
            'image' => 'img/default-board-image.png',
        ]);
    }

    public function test_update_with_new_image_rewrites_image_path_and_stores_file(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        Passport::actingAs($user);

        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $board = Board::factory()->create([
            'workspace_id' => $workspace->id,
            'user_id' => $user->id,
            'name' => 'Original Board',
            'image' => 'img/default-board-image.png',
        ]);

        $response = $this->post("/boards/{$workspace->uuid}/{$board->uuid}", [
            '_method' => 'PUT',
            'name' => 'Updated Board',
            'description' => 'Updated',
            'image' => UploadedFile::fake()->image('updated-board-image.png', 320, 320),
        ], ['Accept' => 'application/json']);

        $response
            ->assertOk()
            ->assertJsonPath('name', 'Updated Board')
            ->assertJsonPath('has_cover', true);

        $newImagePath = $board->fresh()->image;
        $this->assertStringStartsWith('board-images/', $newImagePath);
        Storage::disk('local')->assertExists($newImagePath);
    }
}

