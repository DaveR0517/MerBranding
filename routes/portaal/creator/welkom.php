<?php

use App\Http\Controllers\Creator\WelkomController;
use Illuminate\Support\Facades\Route;

/* Welkom-wizard voor nieuwe creators (App\Services\Welkomwizard): /creator/welkom. Zolang hij niet af is, stuurt WelkomwizardEerst hierheen. */

Route::prefix('welkom')->name('welkom')->controller(WelkomController::class)->group(function () {
    Route::get('/', 'toon');
    Route::post('stap', 'stap')->name('.stap');
    Route::post('profiel', 'profiel')->name('.profiel');
    Route::post('ervaring', 'ervaring')->name('.ervaring');
    Route::post('afronden', 'afronden')->name('.afronden');
});
