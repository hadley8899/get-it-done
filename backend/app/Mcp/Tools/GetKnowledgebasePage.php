<?php

namespace App\Mcp\Tools;

use App\Models\KnowledgebaseItem;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('Read the full markdown of a knowledgebase page.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class GetKnowledgebasePage extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['page' => ['required', 'uuid']]);
        $item = KnowledgebaseItem::query()->where('uuid', $data['page'])->first();
        $workspace = $item?->knowledgebase?->knowledgebaseCategory?->workspace;

        if ($workspace === null) {
            $this->fail('page', 'That page was not found.');
        }

        $this->workspace($request, $workspace->uuid);

        return Response::json(['uuid' => $item->uuid, 'name' => $item->name, 'contents' => $item->contents]);
    }

    public function schema(JsonSchema $schema): array
    {
        return ['page' => $schema->string()->description('Page uuid from search-knowledgebase')->required()];
    }
}
