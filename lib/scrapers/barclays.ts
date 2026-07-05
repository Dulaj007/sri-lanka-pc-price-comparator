import * as cheerio from "cheerio";

import { fetchText } from "../http";
import { parsePrice, toListing } from "../listing";
import type { Listing } from "../types";

/** An older shop whose search only works as a form. */
export async function barclays(query: string): Promise<Listing[]> {
  const html = await fetchText("https://www.barclays.lk/searchresult.asp", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ SearchWord: query, FrmSearchWords: "", hidSearchStringType: "2", from: "" }).toString(),
  });
  const $ = cheerio.load(html);

  return $("ul.products-grid li.item")
    .toArray()
    .flatMap((element) => {
      const card = $(element);
      const link = card.find(".item-title a").first();
      return toListing({
        shop: "barclays.lk",
        title: link.text(),
        url: link.attr("href") ?? "",
        price: parsePrice(card.find(".item-price .regular-price .price").first().text()),
        inStock: card.find(".availability").first().hasClass("in-stock"),
      });
    });
}
