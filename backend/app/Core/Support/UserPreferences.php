<?php

namespace App\Core\Support;

use App\Models\User;

/**
 * A user's app preferences, stored as JSON on the user row and filled in with defaults.
 */
class UserPreferences
{
    public const THEMES = ['system', 'light', 'dark'];

    public const DENSITIES = ['comfortable', 'compact'];

    public const LANDING_PAGES = ['dashboard', 'last_board'];

    /**
     * Board list names containing one of these words count as finished in My work.
     */
    public const DEFAULT_DONE_WORDS = ['done', 'complete', 'completed', 'closed', 'shipped', 'released', 'archive', 'archived'];

    public const MAX_DONE_WORDS = 20;

    /**
     * @return array{theme: string, density: string, landing_page: string, done_words: list<string>}
     */
    public static function defaults(): array
    {
        return [
            'theme' => 'system',
            'density' => 'comfortable',
            'landing_page' => 'dashboard',
            'done_words' => self::DEFAULT_DONE_WORDS,
        ];
    }

    /**
     * @return array{theme: string, density: string, landing_page: string, done_words: list<string>}
     */
    public static function forUser(User $user): array
    {
        $stored = is_array($user->preferences) ? $user->preferences : [];

        return array_merge(self::defaults(), array_intersect_key($stored, self::defaults()));
    }

    /**
     * The user's "finished" words, lower-cased, de-duplicated and safe to use in a REGEXP.
     *
     * @return list<string>
     */
    public static function doneWords(User $user): array
    {
        $words = array_map(
            fn (string $word): string => preg_quote(mb_strtolower(trim($word))),
            self::forUser($user)['done_words']
        );

        $words = array_values(array_unique(array_filter($words, fn (string $word): bool => $word !== '')));

        return $words === [] ? self::DEFAULT_DONE_WORDS : $words;
    }
}
