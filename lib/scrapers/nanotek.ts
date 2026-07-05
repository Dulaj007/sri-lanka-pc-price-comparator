import * as cheerio from "cheerio";

import { fetchText } from "../http";
import { parsePrice, toListing } from "../listing";
import type { Listing } from "../types";

/** This shop only finds exact phrases. Without a result, the longest word is tried alone. */
export async function nanotek(query: string): Promise<Listing[]> {
  const listings = await searchPhrase(query);
  const words = query.split(" ");
  if (listings.length || words.length === 1) return listings;
  return searchPhrase(words.sort((a, b) => b.length - a.length)[0]);
}

async function searchPhrase(query: string): Promise<Listing[]> {
  const $ = cheerio.load(await fetchText(`https://www.nanotek.lk/search?q=${encodeURIComponent(query)}`));

  return $("li.ty-catPage-productListItem")
    .toArray()
    .flatMap((element) => {
      const card = $(element);
      const note = card.find(".ty-productBlock-specialMsg").text();
      return toListing({
        shop: "nanotek.lk",
        title: card.find(".ty-productBlock-title").first().text(),
        url: card.find("a").first().attr("href") ?? "",
        price: parsePrice(card.find(".ty-productBlock-price-retail").first().text()),
        inStock: /in stock/i.test(note) ? true : /out of stock|sold out/i.test(note) ? false : null,
        category: card.find(".ty-productBlock-cat").first().text(),
      });
    });
}
