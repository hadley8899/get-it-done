<?php

namespace Database\Seeders;

use App\Models\BoardTemplate;
use App\Models\BoardTemplateItem;
use Illuminate\Database\Seeder;

class DevBoardTemplateSeeder extends Seeder
{
    /**
     * @var array<string, array{description: string, lists: list<string>}>
     */
    private const TEMPLATES = [
        'Kanban' => [
            'description' => 'Simple three-column flow.',
            'lists' => ['To do', 'In progress', 'Done'],
        ],
        'Scrum sprint' => [
            'description' => 'Sprint board with a review step.',
            'lists' => ['Backlog', 'Sprint backlog', 'In progress', 'Review', 'Done'],
        ],
        'Bug triage' => [
            'description' => 'Track bugs from report to verified fix.',
            'lists' => ['New', 'Confirmed', 'Fixing', 'Verified', "Won't fix"],
        ],
    ];

    public function run(): void
    {
        $dev = DevUserSeeder::user(DevUserSeeder::DEV);

        foreach (self::TEMPLATES as $name => $template) {
            $boardTemplate = BoardTemplate::factory()->create([
                'user_id' => $dev->id,
                'name' => $name,
                'description' => $template['description'],
            ]);

            foreach ($template['lists'] as $index => $listName) {
                BoardTemplateItem::factory()->create([
                    'board_template_id' => $boardTemplate->id,
                    'name' => $listName,
                    'order' => $index + 1,
                ]);
            }
        }
    }
}
