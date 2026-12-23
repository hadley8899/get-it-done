<?php

use App\Http\Controllers\OAuthLoginController;
use Illuminate\Support\Facades\Route;

// Browser sign-in used only while connecting an AI assistant (OAuth). The React app signs in through the API.
Route::get('oauth/login', [OAuthLoginController::class, 'show'])->name('login');
Route::post('oauth/login', [OAuthLoginController::class, 'login'])->middleware('throttle:6,1,oauth-login')->name('oauth.login');
Route::post('oauth/logout', [OAuthLoginController::class, 'logout'])->name('oauth.logout');
