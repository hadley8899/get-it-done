<?php

namespace App\Mcp\Tools;

use App\Models\KnowledgebaseItem;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Str;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Search knowledgebase pages in a workspace by title or content. Returns up to 20 matches.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class SearchKnowledgebase extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'workspace' => ['required', 'uuid'],
            'query' => ['nullable', 'string', 'max:200'],
        ]);
        $workspace = $this->workspace($request, $data['workspace']);
        $term = '%' . addcslashes($data['query'] ?? '', '%_\\') . '%';

        $items = KnowledgebaseItem::query()
            ->whereHas('knowledgebase.knowledgebaseCategory', fn ($query) => $query->where('workspace_id', $workspace->id))
            ->where(fn ($query) => $query->where('name', 'like', $term)->orWhere('contents', 'like', $term))
            ->with('knowledgebase.knowledgebaseCategory')
            ->latest('updated_at')
            ->limit(20)
            ->get();

        return Response::json($items->map(fn ($item) => [
            'uuid' => $item->uuid,
            'name' => $item->name,
            'knowledgebase' => $item->knowledgebase->name,
            'category' => $item->knowledgebase->knowledgebaseCategory->name,
            'excerpt' => Str::limit((string) $item->contents, 200),
        ]));
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'workspace' => $schema->string()->description('Workspace uuid')->required(),
            'query' => $schema->string()->description('Text to look for. Leave out to list recent pages.'),
        ];
    }
}
