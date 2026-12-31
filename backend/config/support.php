<?php

/*
| Where feedback from people using the app is emailed. Without an address it is only stored: read it with
| `php artisan feedback:list`.
*/
return [
    'email' => env('SUPPORT_EMAIL'),
];
