"use client";

import {
  setDynamicProducts,
  setLiveStock,
  type CatalogProduct,
} from "@/lib/catalog/products";

/**
 * Gives the browser the owner-added products and live stock, so the cart and
 * checkout can look them up like code catalog items. Renders nothing.
 */
export function CatalogRegistry({
  products,
  stock,
}: {
  products: CatalogProduct[];
  stock: Record<string, number>;
}) {
  setDynamicProducts(products);
  setLiveStock(stock);
  return null;
}
