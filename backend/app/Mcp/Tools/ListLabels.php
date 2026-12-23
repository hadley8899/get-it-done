<?php

namespace App\Mcp\Tools;

use App\Models\Label;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('List the labels of a workspace.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class ListLabels extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['workspace' => ['required', 'uuid']]);
        $workspace = $this->workspace($request, $data['workspace']);

        return Response::json(Label::query()->where('workspace_id', $workspace->id)->orderBy('name')->get(['name', 'color']));
    }

    public function schema(JsonSchema $schema): array
    {
        return ['workspace' => $schema->string()->description('Workspace uuid')->required()];
    }
}
