<?php

use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

Route::apiResource('products', ProductController::class);

Route::prefix('catalog')->group(function () {
    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('categories/{category}/products', [CategoryController::class, 'products']);
});
