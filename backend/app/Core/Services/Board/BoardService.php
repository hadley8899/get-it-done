<?php

namespace App\Core\Services\Board;

use App\Models\Board;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Laravel\Facades\Image;

abstract class BoardService
{
    /**
     * Board images double as full-screen backgrounds, so keep them large enough to stay sharp.
     */
    protected const MAX_IMAGE_WIDTH = 2400;

    protected const MAX_IMAGE_HEIGHT = 1600;

    protected const DEFAULT_IMAGE = 'img/default-board-image.png';

    /**
     * @param Board $board
     * @param UploadedFile|null $image
     * @return Board
     */
    protected function addImageToBoardIfExists(Board $board, ?UploadedFile $image = null): Board
    {
        if ($image !== null) {
            $this->deleteStoredImage($board);

            $filename = Str::uuid() . '.' . $image->extension();
            $databasePath = "board-images/$filename";
            $disk = Storage::disk('local');

            // Make sure the folder exists
            $disk->makeDirectory('board-images');

            Image::read($image)
                ->scaleDown(self::MAX_IMAGE_WIDTH, self::MAX_IMAGE_HEIGHT)
                ->save($disk->path($databasePath));

            $board->image = $databasePath;
        } elseif (!$board->image) {
            $board->image = self::DEFAULT_IMAGE;
        }

        return $board;
    }

    protected function removeImage(Board $board): Board
    {
        $this->deleteStoredImage($board);
        $board->image = self::DEFAULT_IMAGE;

        return $board;
    }

    private function deleteStoredImage(Board $board): void
    {
        $path = $board->coverPath();

        if ($path !== null) {
            Storage::disk('local')->delete($path);
        }
    }
}
