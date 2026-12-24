import { unstable_cache } from "next/cache";

import { ShopError } from "./http";
import { findById, matchesQuery } from "./parts";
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

export type SearchRequest = { query: string } | { part: string };

/** Listings of one shop for a free text, or for a part of the builder. */
export async function searchShop(shop: string, request: SearchRequest): Promise<ShopResult> {
  const option = "part" in request ? findById(request.part) : undefined;
  const query = "query" in request ? request.query : (option?.query ?? "");
  const accepts = option ? option.accepts : ({ title }: Listing) => matchesQuery(query, title);
  try {
    const { listings, checkedAt } = await askShop(shop, query.toLowerCase());
    const unique = new Map(listings.filter(accepts).map((listing) => [listing.url, listing]));
    return { shop, ok: true, listings: [...unique.values()].sort((a, b) => a.price - b.price), checkedAt };
  } catch (error) {
    if (!(error instanceof ShopError)) console.error(`${shop} failed for "${query}"`, error);
    return {
      shop,
      ok: false,
      listings: [],
      checkedAt: new Date().toISOString(),
      error: error instanceof ShopError ? error.message : "Could not be read",
    };
  }
}
