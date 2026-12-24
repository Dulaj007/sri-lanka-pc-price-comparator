import { toListing } from "./listing";
import type { Listing } from "./types";

interface StoreProduct {
  name: string;
  permalink: string;
  is_in_stock: boolean;
  categories: { name: string; slug: string }[];
  prices: { price: string; regular_price: string; currency_minor_unit: number };
}

export interface StorePages {
  pages: number;
  perPage?: number;
}

/**
 * WooCommerce shops have a public product API. It is exact about sale prices and stock,
 * and one answer has about 5 KB instead of 300 KB for the search page.
 * `load` does the request, because this runs on the server and in the browser.
 */
export async function searchStore(
  shop: string,
  { pages, perPage }: StorePages,
  query: string,
  load: (url: string) => Promise<StoreProduct[]>,
): Promise<Listing[]> {
  const page = (number: number) => {
    const url = new URL(`https://${shop}/wp-json/wc/store/v1/products`);
    url.searchParams.set("search", query);
    url.searchParams.set("_fields", "name,permalink,prices,is_in_stock,categories");
    if (number > 1) url.searchParams.set("page", String(number));
    if (perPage) url.searchParams.set("per_page", String(perPage));
    return load(url.href);
  };

  const products = await page(1);
  if (products.length === (perPage ?? 10) && pages > 1) {
    const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2)));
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
}
