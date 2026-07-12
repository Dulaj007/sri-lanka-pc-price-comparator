import { NextRequest, NextResponse } from "next/server";

import { findById } from "@/lib/parts";
import { SearchRequest, searchShop } from "@/lib/search";
import { searchedShops } from "@/lib/shops";

export const maxDuration = 45; // A shop with a long crawl delay can need a while

const refuse = (error: string) => NextResponse.json({ error }, { status: 400 });

/**
 * GET /api/search?q=rtx 5060        free text
 * GET /api/search?part=rtx-5060     a part of the builder
 * Add &shop=nanotek.lk to ask one shop only. The pages do that, so fast shops show up first.
 */
export async function GET({ nextUrl }: NextRequest) {
  const part = nextUrl.searchParams.get("part");
  const query = nextUrl.searchParams.get("q")?.replace(/\s+/g, " ").trim() ?? "";
  const shop = nextUrl.searchParams.get("shop");

  if (part ? !findById(part) : query.length < 2 || query.length > 80) {
    return refuse("Use ?q= with 2 to 80 characters, or ?part= with the id of a part.");
  }
  if (shop && !searchedShops.some(({ host }) => host === shop)) return refuse("This shop is not known.");

  const request: SearchRequest = part ? { part } : { query };
  const asked = shop ? [shop] : searchedShops.map(({ host }) => host);
  const results = await Promise.all(asked.map((host) => searchShop(host, request)));

  // Good answers may be shared between visitors. Failed ones should be tried again
  const allOk = results.every(({ ok }) => ok);
  return NextResponse.json(shop ? results[0] : { shops: results }, {
    headers: { "Cache-Control": allOk ? "public, s-maxage=900, stale-while-revalidate=3600" : "no-store" },
  });
}
