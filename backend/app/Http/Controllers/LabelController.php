<?php

namespace App\Http\Controllers;

use App\Http\Resources\Task\LabelResource;
use App\Models\Label;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** A workspace's labels. Workspace access is checked by middleware. */
class LabelController extends Controller
{
    public function index(Workspace $workspace): JsonResponse
    {
        return response()->json(LabelResource::collection(
            Label::query()->where('workspace_id', $workspace->id)->orderBy('name')->get()
        ));
    }

    public function store(Request $request, Workspace $workspace): JsonResponse
    {
        $data = $request->validate($this->rules($workspace));
        $label = Label::query()->create([...$data, 'workspace_id' => $workspace->id]);

        return response()->json(new LabelResource($label), 201);
    }

    public function update(Request $request, Workspace $workspace, string $label): JsonResponse
    {
        $label = $this->find($workspace, $label);
        $label->update($request->validate($this->rules($workspace, $label)));

        return response()->json(new LabelResource($label));
    }

    public function destroy(Workspace $workspace, string $label): JsonResponse
    {
        $label = $this->find($workspace, $label);
        $label->tasks()->detach();
        $label->delete();

        return response()->json(null, 204);
    }

    private function find(Workspace $workspace, string $uuid): Label
    {
        return Label::query()->where('workspace_id', $workspace->id)->where('uuid', $uuid)->firstOrFail();
    }

    private function rules(Workspace $workspace, ?Label $ignore = null): array
    {
        $unique = Rule::unique('labels', 'name')->where('workspace_id', $workspace->id)->ignore($ignore?->id);

        return [
            'name' => ['required', 'string', 'max:40', $unique],
            'color' => ['required', 'string', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ];
    }
}
