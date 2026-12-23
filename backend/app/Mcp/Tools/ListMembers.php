<?php

namespace App\Mcp\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[Description('List the people in a workspace, to assign tasks to.')]
#[IsReadOnly(true)]
#[IsOpenWorld(false)]
class ListMembers extends GetItDoneTool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['workspace' => ['required', 'uuid']]);
        $workspace = $this->workspace($request, $data['workspace']);

        return Response::json($workspace->members()->with('user')->get()
            ->pluck('user')
            ->push($workspace->user)
            ->filter()
            ->unique('id')
            ->map(fn ($user) => ['uuid' => $user->uuid, 'name' => $user->name])
            ->values());
    }

    public function schema(JsonSchema $schema): array
    {
        return ['workspace' => $schema->string()->description('Workspace uuid')->required()];
    }
}
