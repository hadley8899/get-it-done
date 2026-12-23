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
     * Days a task stays visible in a finished column before the board hides it; 0 means never hide.
     */
    public const HIDE_DONE_AFTER_DAYS = [0, 7, 14, 30, 90];

    public const DEFAULT_HIDE_DONE_AFTER_DAYS = 14;

    /**
     * @return array{theme: string, density: string, landing_page: string, done_words: list<string>, hide_done_after_days: int, email_notifications: bool}
     */
    public static function defaults(): array
    {
        return [
            'theme' => 'system',
            'density' => 'comfortable',
            'landing_page' => 'dashboard',
            'done_words' => self::DEFAULT_DONE_WORDS,
            'hide_done_after_days' => self::DEFAULT_HIDE_DONE_AFTER_DAYS,
            'email_notifications' => true,
        ];
    }

    /**
     * @return array{theme: string, density: string, landing_page: string, done_words: list<string>, hide_done_after_days: int, email_notifications: bool}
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

    /**
     * Pattern matching a lower-cased list name that contains one of the user's finished words.
     * Works both as a MySQL REGEXP and, wrapped in delimiters, with preg_match.
     */
    public static function doneListPattern(User $user): string
    {
        return '(^|[^a-z0-9])('.implode('|', self::doneWords($user)).')([^a-z0-9]|$)';
    }

    public static function isDoneListName(User $user, string $name): bool
    {
        return preg_match('~'.self::doneListPattern($user).'~u', mb_strtolower($name)) === 1;
    }

    /**
     * Tasks that entered a finished column before this moment are hidden from the board,
     * or null when the user never hides them.
     */
    public static function hideDoneBefore(User $user): ?\Illuminate\Support\Carbon
    {
        $days = (int) self::forUser($user)['hide_done_after_days'];

        return $days > 0 ? now()->subDays($days) : null;
    }
}
