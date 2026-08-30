import { fetchText, ShopError } from "../http";
import { searchStore, StorePages } from "../storeApi";

export const wooCommerce = (shop: string, pages: StorePages) => (query: string) =>
  searchStore(shop, pages, query, async (url) => {
    const text = await fetchText(url);
    try {
      return JSON.parse(text);
    } catch {
      throw new ShopError("Sent an answer that could not be read");
    }
  });
