import type { Listing } from "../types";
import { barclays } from "./barclays";
import { gamestreet } from "./gamestreet";
import { nanotek } from "./nanotek";
import { techzone } from "./techzone";
import { wooCommerce } from "./woocommerce";

/** A new shop needs an entry here and one in lib/shops.ts. */
export const scrapers: Record<string, (query: string) => Promise<Listing[]>> = {
  "pcbuilders.lk": wooCommerce("pcbuilders.lk", { pages: 3 }),
  "mdcomputers.lk": wooCommerce("mdcomputers.lk", { pages: 1, perPage: 100 }),
  "techzone.lk": techzone,
  "gamestreet.lk": gamestreet,
  "nanotek.lk": nanotek,
  "barclays.lk": barclays,
};
