<?php

namespace Database\Seeders;

use App\Core\Support\UserPreferences;
use App\Models\Board;
use App\Models\BoardList;
use App\Models\Label;
use App\Models\TaskLink;
use App\Models\Task;
use App\Models\TaskAttachment;
use App\Models\TaskComment;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceInvite;
use App\Models\WorkspaceMember;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DevWorkspaceSeeder extends Seeder
{
    private const STANDARD_LISTS = ['To do', 'In progress', 'Blocked', 'Done'];

    /**
     * Workspaces as seen from the main dev account:
     * owned with a team, owned solo, shared with dev, inviting dev, and one dev must never see.
     *
     * @var list<array{
     *     name: string,
     *     description: string,
     *     owner: string,
     *     members: list<string>,
     *     boards: list<array{name: string, description: string, lists?: list<string>, tasks: list<string>, extra_tasks?: int, deleted?: bool}>
     * }>
     */
    private const WORKSPACES = [
        [
            'name' => 'Product Launch',
            'description' => 'Everything for the spring product launch.',
            'owner' => DevUserSeeder::DEV,
            'members' => [DevUserSeeder::ALEX, DevUserSeeder::SAM, DevUserSeeder::JORDAN],
            'boards' => [
                [
                    'name' => 'Website Redesign',
                    'description' => 'New marketing site and pricing page.',
                    'tasks' => [
                        'Audit current site analytics',
                        'Wireframe new homepage',
                        'Write copy for pricing page',
                        'Choose hosting for the new site',
                        'Set up redirects from old URLs',
                        'Accessibility review of navigation',
                        'Compress hero images',
                        'Add cookie consent banner',
                        'Fix layout shift on mobile header',
                        'Hook up contact form to CRM',
                        'Create 404 page',
                        'Sign off final design with stakeholders',
                    ],
                ],
                [
                    'name' => 'Mobile App',
                    'description' => 'iOS and Android release 2.0.',
                    'lists' => ['Backlog', 'In progress', 'Review', 'Done'],
                    'tasks' => [
                        'Offline mode for task list',
                        'Push notification permissions flow',
                        'Dark mode polish',
                        'Crash on login with expired token',
                        'Upgrade React Native',
                        'App Store screenshots',
                        'Biometric unlock',
                        'Sync conflicts when editing offline',
                    ],
                ],
                [
                    'name' => 'Marketing Campaign',
                    'description' => 'Launch-week campaign across email and social.',
                    'tasks' => [
                        'Draft launch email sequence',
                        'Book podcast interviews',
                        'Design social media assets',
                        'Brief the PR agency',
                        'Set up UTM tracking',
                        'Schedule launch-day posts',
                    ],
                ],
                [
                    'name' => 'Feature Backlog',
                    'description' => 'Large board for testing scrolling and performance.',
                    'lists' => ['Triage', 'Backlog'],
                    'tasks' => ['Review incoming feature requests'],
                    'extra_tasks' => 160,
                ],
                [
                    'name' => 'Old Roadmap',
                    'description' => 'Soft-deleted board; should not appear anywhere.',
                    'tasks' => ['Q1 planning'],
                    'deleted' => true,
                ],
            ],
        ],
        [
            'name' => 'Personal',
            'description' => 'My own projects.',
            'owner' => DevUserSeeder::DEV,
            'members' => [],
            'boards' => [
                [
                    'name' => 'Home Projects',
                    'description' => 'Things to sort out around the house.',
                    'lists' => ['To do', 'Doing', 'Done'],
                    'tasks' => ['Fix the garden fence', 'Paint the spare room', 'Book boiler service', 'Clear out the garage'],
                ],
                [
                    'name' => 'Learning',
                    'description' => 'Courses and reading list.',
                    'lists' => ['Want to learn', 'Learning', 'Done'],
                    'tasks' => ['Finish TypeScript course', 'Read Designing Data-Intensive Applications', 'Try out Laravel Reverb'],
                ],
                [
                    'name' => 'Ideas',
                    'description' => 'Empty board for testing empty states.',
                    'lists' => [],
                    'tasks' => [],
                ],
            ],
        ],
        [
            'name' => 'Client Work',
            'description' => 'Agency projects; owned by Alex and shared with Dev.',
            'owner' => DevUserSeeder::ALEX,
            'members' => [DevUserSeeder::DEV, DevUserSeeder::CASEY],
            'boards' => [
                [
                    'name' => 'Acme Website',
                    'description' => 'Rebuild for Acme Ltd.',
                    'tasks' => [
                        'Kick-off call with Acme',
                        'Migrate blog posts',
                        'Set up staging environment',
                        'Content freeze sign-off',
                        'Performance budget review',
                        'Go-live checklist',
                    ],
                ],
                [
                    'name' => 'Support Queue',
                    'description' => 'Ongoing client support requests.',
                    'lists' => ['New', 'Investigating', 'Waiting on client', 'Resolved'],
                    'tasks' => ['Password reset emails not arriving', 'Invoice PDF has wrong VAT number', 'Add new staff accounts', 'Slow search on products page'],
                ],
            ],
        ],
        [
            'name' => 'Operations',
            'description' => 'Owned by Sam; Dev has a pending invite.',
            'owner' => DevUserSeeder::SAM,
            'members' => [DevUserSeeder::JORDAN],
            'boards' => [
                [
                    'name' => 'Infrastructure',
                    'description' => 'Servers, backups and monitoring.',
                    'tasks' => ['Rotate database credentials', 'Test backup restore', 'Upgrade to PHP 8.4', 'Set up uptime alerts'],
                ],
            ],
        ],
        [
            'name' => 'Private Research',
            'description' => 'Owned by Casey; Dev must never see this (workspace isolation).',
            'owner' => DevUserSeeder::CASEY,
            'members' => [],
            'boards' => [
                [
                    'name' => 'Secret Experiments',
                    'description' => 'Not shared with anyone.',
                    'tasks' => ['Prototype new pricing model', 'Competitor teardown'],
                ],
            ],
        ],
    ];

    public function run(): void
    {
        foreach (self::WORKSPACES as $definition) {
            $workspace = $this->createWorkspace($definition);
            $people = $this->workspacePeople($workspace);

            foreach ($definition['boards'] as $boardDefinition) {
                $this->createBoard($workspace, $people, $boardDefinition);
            }
        }

        $this->createInvites();
        $this->createAttachments();
        $this->createTaskExtras();
    }

    /**
     * @param array{name: string, description: string, owner: string, members: list<string>} $definition
     */
    private function createWorkspace(array $definition): Workspace
    {
        $workspace = Workspace::factory()->create([
            'user_id' => DevUserSeeder::user($definition['owner'])->id,
            'name' => $definition['name'],
            'description' => $definition['description'],
        ]);

        foreach ($definition['members'] as $email) {
            WorkspaceMember::factory()->create([
                'workspace_id' => $workspace->id,
                'user_id' => DevUserSeeder::user($email)->id,
            ]);
        }

        return $workspace;
    }

    /**
     * @return Collection<int, User>
     */
    private function workspacePeople(Workspace $workspace): Collection
    {
        $memberIds = $workspace->members()->pluck('user_id');

        return User::query()->whereIn('id', $memberIds->push($workspace->user_id))->get();
    }

    /**
     * @param Collection<int, User> $people
     * @param array{name: string, description: string, lists?: list<string>, tasks: list<string>, extra_tasks?: int, deleted?: bool} $definition
     */
    private function createBoard(Workspace $workspace, Collection $people, array $definition): void
    {
        $board = Board::factory()->create([
            'workspace_id' => $workspace->id,
            'user_id' => $workspace->user_id,
            'name' => $definition['name'],
            'description' => $definition['description'],
        ]);

        $lists = collect($definition['lists'] ?? self::STANDARD_LISTS)
            ->values()
            ->map(fn (string $name, int $index): BoardList => BoardList::factory()->create([
                'board_id' => $board->id,
                'name' => $name,
                'position' => $index + 1,
            ]));

        if ($lists->isNotEmpty()) {
            foreach ($definition['tasks'] as $index => $taskName) {
                $this->createTask($lists[$index % $lists->count()], $people, $taskName);
            }

            for ($i = 0; $i < ($definition['extra_tasks'] ?? 0); $i++) {
                $this->createTask($lists->last(), $people);
            }
        }

        if ($definition['deleted'] ?? false) {
            $board->delete();
        }
    }

    /**
     * @param Collection<int, User> $people
     */
    private function createTask(BoardList $list, Collection $people, ?string $name = null): void
    {
        $attributes = [
            'board_list_id' => $list->id,
            'user_id' => $people->random()->id,
            'assigned_to' => fake()->boolean(90) ? $people->random()->id : null,
            'points' => fake()->boolean(70) ? fake()->randomElement(Task::POINT_VALUES) : null,
            'priority' => fake()->boolean(60) ? Task::DEFAULT_PRIORITY : fake()->randomElement(Task::PRIORITIES),
            'position' => Task::query()->where('board_list_id', $list->id)->count() + 1,
        ];

        if ($name !== null) {
            $attributes['name'] = $name;
        }

        if (fake()->boolean(35)) {
            $attributes['description'] = null;
        }

        $task = Task::factory()->create($attributes);

        // Spread finished work over the last few months so boards have older done tasks to hide.
        if (preg_match('/\b('.implode('|', UserPreferences::DEFAULT_DONE_WORDS).')\b/i', $list->name)) {
            $task->forceFill(['list_entered_at' => now()->subDays(fake()->numberBetween(0, 120))->subMinutes(fake()->numberBetween(0, 1440))])->saveQuietly();
        }

        if (fake()->boolean(30)) {
            TaskComment::factory()
                ->count(fake()->numberBetween(1, 3))
                ->sequence(fn (): array => ['user_id' => $people->random()->id])
                ->create(['task_id' => $task->id]);
        }
    }

    private function createInvites(): void
    {
        $productLaunch = Workspace::query()->where('name', 'Product Launch')->firstOrFail();
        $operations = Workspace::query()->where('name', 'Operations')->firstOrFail();

        WorkspaceInvite::factory()->create(['workspace_id' => $productLaunch->id, 'email' => DevUserSeeder::CASEY]);
        WorkspaceInvite::factory()->create(['workspace_id' => $productLaunch->id, 'email' => 'new.person@example.test']);
        WorkspaceInvite::factory()->expired()->create(['workspace_id' => $productLaunch->id, 'email' => 'old.contact@example.test']);
        WorkspaceInvite::factory()->create(['workspace_id' => $operations->id, 'email' => DevUserSeeder::DEV]);
    }

    /**
     * Due dates (past and future), labels, checklists, links, a repeating task and an archived one.
     */
    private function createTaskExtras(): void
    {
        $workspace = Workspace::query()->where('name', 'Product Launch')->firstOrFail();
        $labels = collect(['bug' => '#e5484d', 'idea' => '#8e4ec6', 'tech debt' => '#f76b15'])
            ->map(fn (string $color, string $name) => Label::query()->create(['workspace_id' => $workspace->id, 'name' => $name, 'color' => $color]))
            ->values();
        $tasks = Task::query()
            ->whereHas('boardList.board', fn ($boards) => $boards->where('name', 'Website Redesign'))
            ->orderBy('id')
            ->get();

        foreach ($tasks as $index => $task) {
            $task->due_date = today()->addDays($index * 3 - 6);
            $task->saveQuietly();
            $task->labels()->attach($labels[$index % $labels->count()]->id);
        }

        foreach (['Draft it', 'Get feedback', 'Publish'] as $position => $text) {
            $tasks[0]->checklistItems()->create(['text' => $text, 'is_done' => $position === 0, 'position' => $position + 1]);
        }

        TaskLink::query()->create(['task_id' => $tasks[0]->id, 'linked_task_id' => $tasks[1]->id, 'type' => TaskLink::BLOCKED_BY]);
        $tasks[2]->forceFill(['recurrence' => 'weekly'])->saveQuietly();
        $tasks->last()->forceFill(['archived_at' => now()])->saveQuietly();
    }

    /**
     * Attach real files on the local disk so previews and downloads work.
     */
    private function createAttachments(): void
    {
        $tasks = Task::query()
            ->whereHas('boardList.board', fn ($boards) => $boards->where('name', 'Website Redesign'))
            ->orderBy('id')
            ->take(3)
            ->get();

        foreach ($tasks as $task) {
            $this->attachFile($task, 'meeting-notes.txt', 'text/plain', implode("\n\n", fake()->paragraphs(4)));
        }

        $image = $this->placeholderPng();

        if ($image !== null && $tasks->isNotEmpty()) {
            $this->attachFile($tasks->first(), 'homepage-mockup.png', 'image/png', $image);
        }
    }

    private function attachFile(Task $task, string $originalName, string $mimeType, string $contents): void
    {
        $extension = pathinfo($originalName, PATHINFO_EXTENSION);
        $path = "task-attachments/{$task->uuid}/" . Str::random(40) . ".{$extension}";

        Storage::disk('local')->put($path, $contents);

        TaskAttachment::factory()->create([
            'task_id' => $task->id,
            'user_id' => $task->user_id,
            'original_name' => $originalName,
            'storage_path' => $path,
            'mime_type' => $mimeType,
            'extension' => $extension,
            'size_bytes' => strlen($contents),
            'is_image' => str_starts_with($mimeType, 'image/'),
        ]);
    }

    private function placeholderPng(): ?string
    {
        if (!function_exists('imagecreatetruecolor')) {
            return null;
        }

        $image = imagecreatetruecolor(640, 360);
        imagefill($image, 0, 0, imagecolorallocate($image, 52, 101, 164));
        imagefilledrectangle($image, 40, 40, 600, 110, imagecolorallocate($image, 255, 255, 255));
        imagefilledrectangle($image, 40, 150, 300, 320, imagecolorallocate($image, 230, 236, 245));
        imagefilledrectangle($image, 340, 150, 600, 320, imagecolorallocate($image, 230, 236, 245));

        ob_start();
        imagepng($image);

        return (string) ob_get_clean();
    }
}
