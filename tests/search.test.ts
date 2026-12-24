import { describe, expect, it } from "vitest";

import { relevant } from "@/lib/parts";
import { searchStore } from "@/lib/storeApi";

const product = (name: string, price: string, category = "Motherboards") => ({
  name,
  permalink: `https://shop.lk/${name.replace(/ /g, "-")}`,
  is_in_stock: true,
  categories: [{ name: category, slug: category }],
  prices: { price, regular_price: "7000000", currency_minor_unit: 2 },
});

describe("store API", () => {
  it("reads prices in cents and discounts", async () => {
    const listings = await searchStore("shop.lk", { pages: 1 }, "b650", async () => [product("MSI PRO B650M P DDR5 MOTHERBOARD", "5200000")]);
    expect(listings).toMatchObject([{ price: 52000, oldPrice: 70000, inStock: true, kind: "motherboard" }]);
  });
  it("loads more pages only if the first one is full", async () => {
    const asked: string[] = [];
    const load = (size: number) => async (url: string) => {
      asked.push(new URL(url).searchParams.get("page") ?? "1");
      return Array.from({ length: size }, (_, i) => product(`Board ${i}`, "100"));
    };
    await searchStore("shop.lk", { pages: 3 }, "b650", load(9));
    expect(asked).toEqual(["1"]);
    await searchStore("shop.lk", { pages: 3 }, "b650", load(10));
    expect(asked).toEqual(["1", "1", "2", "3"]);
  });
  it("keeps what was asked for, sorted and without doubles", async () => {
    const board = product("MSI PRO B650M P DDR5 MOTHERBOARD", "5200000");
    const listings = await searchStore("shop.lk", { pages: 1 }, "b650", async () => [
      board, board, product("ASROCK B650M PG LIGHTNING", "4900000"), product("Antec Atom B650 650W Power Supply", "1850000", "Power Supply"), product("MSI B850 GAMING PLUS", "9300000"),
    ]);
    expect(relevant("b650", listings).map(({ price }) => price)).toEqual([49000, 52000]);
    expect(relevant("q:b650 msi", listings)).toHaveLength(1);
    expect(relevant("unknown", listings)).toEqual([]);
  });
});
