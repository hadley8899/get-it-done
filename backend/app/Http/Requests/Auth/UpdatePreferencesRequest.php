<?php

namespace App\Http\Requests\Auth;

use App\Core\Support\UserPreferences;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class UpdatePreferencesRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Auth::check();
    }

    /**
     * Every field is optional so each settings section can save on its own.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'timezone' => ['sometimes', 'nullable', 'string', 'timezone:all'],
            'theme' => ['sometimes', 'string', Rule::in(UserPreferences::THEMES)],
            'density' => ['sometimes', 'string', Rule::in(UserPreferences::DENSITIES)],
            'landing_page' => ['sometimes', 'string', Rule::in(UserPreferences::LANDING_PAGES)],
            'done_words' => ['sometimes', 'array', 'min:1', 'max:'.UserPreferences::MAX_DONE_WORDS],
            'done_words.*' => ['required', 'string', 'max:40', 'regex:/^[\pL\pN ]+$/u'],
            'email_notifications' => ['sometimes', 'boolean'],
            'hide_done_after_days' => ['sometimes', 'integer', Rule::in(UserPreferences::HIDE_DONE_AFTER_DAYS)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'timezone.timezone' => 'Choose a timezone from the list.',
            'done_words.min' => 'Add at least one word.',
            'done_words.max' => 'Use at most '.UserPreferences::MAX_DONE_WORDS.' words.',
            'done_words.*.regex' => 'Words can only contain letters, numbers and spaces.',
            'done_words.*.max' => 'Each word can be at most 40 characters.',
        ];
    }
}
