import * as cheerio from "cheerio";

import { fetchText } from "../http";
import { parsePrice, toListing } from "../listing";
import type { Listing } from "../types";

/** A WooCommerce shop with its product API switched off, so the search page is read. */
export async function techzone(query: string): Promise<Listing[]> {
  const $ = cheerio.load(await fetchText(`https://techzone.lk/?s=${encodeURIComponent(query)}&post_type=product`));

  return $("ul.products li.product")
    .toArray()
    .flatMap((element) => {
      const card = $(element);
      const classes = card.attr("class") ?? "";
      const price = card.find(".price").first();
      // On sale: <ins>new price</ins> <del>old price</del>, in any order
      const current = price.find("ins .woocommerce-Price-amount").first();
      return toListing({
        shop: "techzone.lk",
        title: card.find(".woocommerce-loop-product__title").first().text(),
        url: card.find("a.woocommerce-loop-product__link").first().attr("href") ?? "",
        price: parsePrice((current.length ? current : price.find(".woocommerce-Price-amount").first()).text()),
        oldPrice: parsePrice(price.find("del .woocommerce-Price-amount").first().text()),
        inStock: !classes.includes("outofstock"),
        category: [...classes.matchAll(/product_cat-([\w-]+)/g)].map((match) => match[1]).join(" "),
      });
    });
}
