<?php

namespace App\Services;

use App\Models\Category;
use Illuminate\Support\Collection;

class CategoryService
{
    public function allWithProductCounts(): Collection
    {
        return Category::withCount('products')->orderBy('name')->get();
    }

    public function activeProducts(Category $category): Collection
    {
        return $category->products()->where('is_active', true)->get();
    }
}
