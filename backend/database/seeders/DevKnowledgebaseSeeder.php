<?php

namespace Database\Seeders;

use App\Models\Knowledgebase;
use App\Models\KnowledgebaseCategory;
use App\Models\KnowledgebaseItem;
use App\Models\Workspace;
use Illuminate\Database\Seeder;

class DevKnowledgebaseSeeder extends Seeder
{
    /**
     * Workspace name => category name => knowledgebase name => item title => markdown (null = generated).
     * A category key of "Parent/Child" creates a nested category.
     *
     * @var array<string, array<string, array<string, array<string, string|null>>>>
     */
    private const KNOWLEDGEBASES = [
        'Product Launch' => [
            'Engineering' => [
                'Development' => [
                    'Local development setup' => <<<'MD'
                        ## Requirements

                        - Docker Desktop
                        - Node 22+

                        ## Steps

                        1. `cp .env.example .env` and adjust ports if needed
                        2. `docker compose up -d`
                        3. `cd frontend-new && npm install && npm run dev`

                        Log in as `dev@get-it-done.test` / `password`.
                        MD,
                    'Code review guidelines' => <<<'MD'
                        Keep pull requests **small** and focused.

                        | Check | Why |
                        |---|---|
                        | Tests added | Prevent regressions |
                        | No secrets committed | Security |
                        | Docs updated | Future you will thank you |
                        MD,
                    'Branching strategy' => null,
                ],
                'Releases' => [
                    'Release checklist' => <<<'MD'
                        - [ ] All tests green
                        - [ ] Database backup taken
                        - [ ] Migrations reviewed
                        - [ ] Changelog updated
                        - [ ] Smoke test after deploy
                        MD,
                    'Rollback procedure' => null,
                ],
            ],
            'Engineering/Onboarding' => [
                'New starters' => [
                    'First week plan' => null,
                    'Accounts you will need' => null,
                ],
            ],
            'Product' => [
                'Specs' => [
                    'Pricing page requirements' => null,
                    'Mobile app 2.0 scope' => null,
                    'Launch timeline' => null,
                ],
            ],
            'Processes' => [
                'Team' => [
                    'Meeting cadence' => null,
                    'Holiday requests' => null,
                ],
            ],
        ],
        'Personal' => [
            'Notes' => [
                'Reading notes' => [
                    'Designing Data-Intensive Applications' => null,
                ],
            ],
        ],
        'Client Work' => [
            'Acme' => [
                'Acme handbook' => [
                    'Contacts and escalation' => null,
                    'Brand guidelines summary' => null,
                ],
            ],
        ],
        'Private Research' => [
            'Research' => [
                'Findings' => [
                    'Confidential pricing notes' => null,
                ],
            ],
        ],
    ];

    public function run(): void
    {
        foreach (self::KNOWLEDGEBASES as $workspaceName => $categories) {
            $workspace = Workspace::query()->where('name', $workspaceName)->firstOrFail();
            $createdCategories = [];

            foreach ($categories as $categoryPath => $knowledgebases) {
                $category = $this->createCategory($workspace, $categoryPath, $createdCategories);
                $createdCategories[$categoryPath] = $category;

                $this->createKnowledgebases($category, $knowledgebases);
            }
        }
    }

    /**
     * @param array<string, KnowledgebaseCategory> $createdCategories
     */
    private function createCategory(Workspace $workspace, string $categoryPath, array $createdCategories): KnowledgebaseCategory
    {
        $segments = explode('/', $categoryPath);
        $parentPath = count($segments) > 1 ? implode('/', array_slice($segments, 0, -1)) : null;

        return KnowledgebaseCategory::factory()->create([
            'workspace_id' => $workspace->id,
            'parent_id' => $parentPath !== null ? $createdCategories[$parentPath]->id : null,
            'name' => end($segments),
            'position' => count($createdCategories) + 1,
        ]);
    }

    /**
     * @param array<string, array<string, string|null>> $knowledgebases
     */
    private function createKnowledgebases(KnowledgebaseCategory $category, array $knowledgebases): void
    {
        $position = 1;

        foreach ($knowledgebases as $knowledgebaseName => $items) {
            $knowledgebase = Knowledgebase::factory()->create([
                'category_id' => $category->id,
                'name' => $knowledgebaseName,
                'position' => $position++,
            ]);

            $itemPosition = 1;

            foreach ($items as $title => $contents) {
                $attributes = [
                    'knowledgebase_id' => $knowledgebase->id,
                    'name' => $title,
                    'position' => $itemPosition++,
                ];

                if ($contents !== null) {
                    $attributes['contents'] = $contents;
                }

                KnowledgebaseItem::factory()->create($attributes);
            }
        }
    }
}
