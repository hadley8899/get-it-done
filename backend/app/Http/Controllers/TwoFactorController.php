<?php

namespace App\Http\Controllers;

use App\Core\Services\Auth\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TwoFactorController extends Controller
{
    public function __construct(private TwoFactorService $twoFactor)
    {
    }

    public function status(Request $request): JsonResponse
    {
        return response()->json(['enabled' => $request->user()->two_factor_confirmed_at !== null]);
    }

    public function begin(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => 'required|string']);
        return response()->json($this->twoFactor->begin($request->user(), $data['current_password']))->header('Cache-Control', 'no-store');
    }

    public function confirm(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => 'required|string', 'code' => 'required|string|digits:6']);
        $codes = $this->twoFactor->confirm($request->user(), $data['current_password'], $data['code']);
        return response()->json(['recovery_codes' => $codes])->header('Cache-Control', 'no-store');
    }

    public function disable(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => 'required|string', 'code' => 'required|string|max:64']);
        $this->twoFactor->disable($request->user(), $data['current_password'], $data['code']);
        return response()->json(['success' => true]);
    }

    public function regenerate(Request $request): JsonResponse
    {
        $data = $request->validate(['current_password' => 'required|string', 'code' => 'required|string|max:64']);
        $codes = $this->twoFactor->regenerate($request->user(), $data['current_password'], $data['code']);
        return response()->json(['recovery_codes' => $codes])->header('Cache-Control', 'no-store');
    }
}
