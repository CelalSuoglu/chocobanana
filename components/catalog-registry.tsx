"use client";

import { setClubIssues, type ClubIssue } from "@/lib/catalog/club-issues";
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
  issues,
}: {
  products: CatalogProduct[];
  stock: Record<string, number>;
  issues: ClubIssue[];
}) {
  setDynamicProducts(products);
  setClubIssues(issues);
  setLiveStock(stock);
  return null;
}
