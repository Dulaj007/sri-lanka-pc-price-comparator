import * as cheerio from "cheerio";

import { fetchText } from "../http";
import { parsePrice, toListing } from "../listing";
import type { Listing } from "../types";

export async function gamestreet(query: string): Promise<Listing[]> {
  const $ = cheerio.load(await fetchText(`https://gamestreet.lk/search.php?searchText=${encodeURIComponent(query)}`));

  return $(".product_content")
    .toArray()
    .flatMap((element) => {
      const card = $(element);
      const link = card.find(".product_title a").first();
      const href = link.attr("href");
      return toListing({
        shop: "gamestreet.lk",
        title: link.text(),
        url: href ? new URL(href, "https://gamestreet.lk/").href : "",
        price: parsePrice(card.find(".redPrice").first().text()),
        inStock: null, // The search page does not say
      });
    });
}
