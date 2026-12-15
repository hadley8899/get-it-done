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

    public function test_uploaded_image_keeps_its_aspect_ratio_for_use_as_a_background(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);

        $this->post("/boards/{$workspace->uuid}", [
            'name' => 'Wide Background',
            'description' => '',
            'image' => UploadedFile::fake()->image('wide.png', 5000, 1500),
        ], ['Accept' => 'application/json'])->assertStatus(201);

        $board = $workspace->boards()->firstOrFail();
        [$width, $height] = getimagesize(Storage::disk('local')->path($board->image));

        $this->assertSame(3840, $width);
        $this->assertSame(1152, $height);
    }

    public function test_update_with_remove_image_deletes_the_cover_and_restores_the_default(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        Storage::disk('local')->put('board-images/existing.png', 'image-bytes');
        $board = Board::factory()->create([
            'workspace_id' => $workspace->id,
            'user_id' => $user->id,
            'image' => 'board-images/existing.png',
        ]);

        $this->post("/boards/{$workspace->uuid}/{$board->uuid}", [
            '_method' => 'PUT',
            'name' => $board->name,
            'description' => '',
            'remove_image' => '1',
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('has_cover', false);

        $this->assertSame('img/default-board-image.png', $board->fresh()->image);
        Storage::disk('local')->assertMissing('board-images/existing.png');
    }

    public function test_replacing_an_image_deletes_the_previous_file(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        Storage::disk('local')->put('board-images/old.png', 'image-bytes');
        $board = Board::factory()->create([
            'workspace_id' => $workspace->id,
            'user_id' => $user->id,
            'image' => 'board-images/old.png',
        ]);

        $this->post("/boards/{$workspace->uuid}/{$board->uuid}", [
            '_method' => 'PUT',
            'name' => $board->name,
            'description' => '',
            'image' => UploadedFile::fake()->image('new.png', 800, 600),
        ], ['Accept' => 'application/json'])->assertOk();

        Storage::disk('local')->assertMissing('board-images/old.png');
        Storage::disk('local')->assertExists($board->fresh()->image);
    }

    public function test_update_can_set_and_clear_a_background_colour(): void
    {
        $user = User::factory()->create();
        Passport::actingAs($user);
        $workspace = Workspace::factory()->create(['user_id' => $user->id]);
        $board = Board::factory()->create(['workspace_id' => $workspace->id, 'user_id' => $user->id]);
        $path = "/boards/{$workspace->uuid}/{$board->uuid}";

        $this->post($path, ['_method' => 'PUT', 'name' => $board->name, 'color' => 'gradient:ocean'], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('color', 'gradient:ocean');

        $this->post($path, ['_method' => 'PUT', 'name' => $board->name, 'color' => ''], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('color', null);
    }
}
