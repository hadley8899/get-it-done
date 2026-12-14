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
     * @param Board $board
     * @param UploadedFile|null $image
     * @return Board
     */
    protected function addImageToBoardIfExists(Board $board, UploadedFile $image = null): Board
    {
        if ($image !== null) {
            $filename = Str::uuid() . '.' . $image->extension();
            $databasePath = "board-images/$filename";
            $disk = Storage::disk('local');

            // Make sure the folder exists
            $disk->makeDirectory('board-images');

            Image::read($image)
                ->cover(200, 200)          // keep aspect-ratio, crop if needed
                ->save($disk->path($databasePath));

            $board->image = $databasePath;
        } elseif (!$board->image) {
            $board->image = 'img/default-board-image.png';
        }

        return $board;
    }
}
