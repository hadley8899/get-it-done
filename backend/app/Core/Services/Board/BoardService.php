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
     * Board images double as full-screen backgrounds, so keep them large enough to stay sharp on 4K screens.
     */
    protected const MAX_IMAGE_WIDTH = 3840;

    protected const MAX_IMAGE_HEIGHT = 2160;

    /**
     * Encoder quality for lossy formats; high enough that gradients and photos show no visible artefacts.
     */
    protected const IMAGE_QUALITY = 90;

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

            Image::decode($image)
                ->scaleDown(self::MAX_IMAGE_WIDTH, self::MAX_IMAGE_HEIGHT)
                ->save($disk->path($databasePath), quality: self::IMAGE_QUALITY);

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
