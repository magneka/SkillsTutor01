<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProductService
{
    public function paginate(?string $search = null, int $perPage = 20): LengthAwarePaginator
    {
        return Product::query()
            ->with('category')
            ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->paginate($perPage);
    }

    public function create(array $attributes): Product
    {
        return Product::create($attributes);
    }

    public function withDetails(Product $product): Product
    {
        return $product->load(['category', 'reviews' => fn ($q) => $q->latest()->limit(10)]);
    }

    public function update(Product $product, array $attributes): Product
    {
        $product->update($attributes);

        return $product->fresh();
    }

    public function delete(Product $product): void
    {
        $product->delete();
    }
}
