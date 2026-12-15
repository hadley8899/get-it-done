<?php

namespace App\Core\Helpers;

use Carbon\Carbon;
use Exception;

class Date
{
    public const STANDARD_DATE_FORMAT = 'Y-m-d H:i:s';

    protected static string $timezone = 'Europe/London';

    /**
     * @param string|null $date
     * @return string|null
     */
    public static function toUserTime(?string $date): ?string
    {
        $timezone = self::userTimezone();

        if (empty($date)) {
            return '';
        }

        return (new Carbon($date, 'UTC'))->setTimezone($timezone)->format(self::STANDARD_DATE_FORMAT);
    }

    /**
     * @param $date
     * @return string
     */
    public static function toUTC($date): string
    {
        $timezone = self::userTimezone();

        if (empty($date)) {
            return '';
        }

        return (new Carbon($date, $timezone))->setTimezone('UTC')->format(self::STANDARD_DATE_FORMAT);
    }

    /**
     * The signed-in user's chosen timezone, falling back to the app default.
     */
    private static function userTimezone(): string
    {
        $timezone = auth()->user()?->timezone;

        return is_string($timezone) && $timezone !== '' ? $timezone : self::$timezone;
    }

    /**
     * @param $sStartDate
     * @param $sEndDate
     * @param string $sFormat
     * @return false|string
     * @throws Exception
     */
    public static function randomDate($sStartDate, $sEndDate, $sFormat = 'Y-m-d H:i:s')
    {
        // Convert the supplied date to timestamp
        $fMin = strtotime($sStartDate);
        $fMax = strtotime($sEndDate);
        // Generate a random number from the start and end dates
        $fVal = random_int($fMin, $fMax);
        // Convert back to the specified date format
        return date($sFormat, $fVal);
    }
}
