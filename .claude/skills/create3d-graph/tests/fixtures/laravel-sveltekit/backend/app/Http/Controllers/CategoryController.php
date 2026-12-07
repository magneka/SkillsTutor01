<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Services\CategoryService;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function __construct(protected CategoryService $categoryService)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json($this->categoryService->allWithProductCounts());
    }

    public function products(Category $category): JsonResponse
    {
        return response()->json([
            'category' => $category,
            'products' => $this->categoryService->activeProducts($category),
        ]);
    }
}
