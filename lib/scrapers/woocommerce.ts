import { fetchText, ShopError } from "../http";
import { toListing } from "../listing";
import type { Listing } from "../types";

interface StoreProduct {
  name: string;
  permalink: string;
  is_in_stock: boolean;
  categories: { name: string; slug: string }[];
  prices: { price: string; regular_price: string; currency_minor_unit: number };
}

/**
 * WooCommerce shops have a public product API. It is exact about sale prices and stock,
 * and one answer has about 5 KB instead of 300 KB for the search page.
 */
export function wooCommerce(shop: string, { pages, perPage }: { pages: number; perPage?: number }) {
  return async (query: string): Promise<Listing[]> => {
    const load = async (page: number) => {
      const url = new URL(`https://${shop}/wp-json/wc/store/v1/products`);
      url.searchParams.set("search", query);
      url.searchParams.set("_fields", "name,permalink,prices,is_in_stock,categories");
      if (page > 1) url.searchParams.set("page", String(page));
      if (perPage) url.searchParams.set("per_page", String(perPage));
      try {
        return JSON.parse(await fetchText(url.href)) as StoreProduct[];
      } catch (error) {
        throw error instanceof ShopError ? error : new ShopError("Sent an answer that could not be read");
      }
    };

    const products = await load(1);
    const pageSize = perPage ?? 10;
    if (products.length === pageSize && pages > 1) {
      const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => load(i + 2)));
      products.push(...rest.flat());
    }

    return products.flatMap(({ name, permalink, is_in_stock, categories, prices }) => {
      const amount = (text: string) => Number(text) / 10 ** prices.currency_minor_unit;
      return toListing({
        shop,
        title: name,
        url: permalink,
        price: amount(prices.price),
        oldPrice: amount(prices.regular_price),
        inStock: is_in_stock,
        category: categories.map((category) => category.name).join(" "),
      });
    });
  };
}
