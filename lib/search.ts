import { unstable_cache } from "next/cache";

import { ShopError } from "./http";
import { findById, relevant } from "./parts";
import { scrapers } from "./scrapers";
import type { Listing, ShopResult } from "./types";

const MAX_AGE = 30 * 60; // Seconds. Prices rarely change within half an hour, and shops get fewer requests

/**
 * Asks one shop and remembers the answer. Failed answers are not stored, and while a new
 * answer is on its way, the last one is used. That also covers a shop that is down for a moment.
 */
const askShop = unstable_cache(
  async (host: string, query: string): Promise<{ listings: Listing[]; checkedAt: string }> => ({
    listings: await scrapers[host](query),
    checkedAt: new Date().toISOString(),
  }),
  // Listings are sorted into kinds before they are stored, so a new version of the site starts fresh
  ["shop", process.env.VERCEL_GIT_COMMIT_SHA ?? "local"],
  { revalidate: MAX_AGE },
);

/** Listings of one shop. `key` is the id of a part, or "q:" and a free text. */
export async function searchShop(shop: string, key: string): Promise<ShopResult> {
  const query = key.startsWith("q:") ? key.slice(2) : (findById(key)?.query ?? "");
  try {
    const { listings, checkedAt } = await askShop(shop, query.toLowerCase());
    return { shop, ok: true, listings: relevant(key, listings), checkedAt };
  } catch (error) {
    if (!(error instanceof ShopError)) console.error(`${shop} failed for "${query}"`, error);
    return {
      shop,
      ok: false,
      listings: [],
      checkedAt: new Date().toISOString(),
      error: error instanceof ShopError ? error.message : "Could not be read",
      ...(error instanceof ShopError && error.refused ? { refused: true } : {}),
    };
  }
}
