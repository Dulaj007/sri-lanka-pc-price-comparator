import { describe, expect, it } from "vitest";

import { checkBuild, fittingOptions, listingsFor, looksWrong, PartResults, pick, repair, total } from "@/lib/build";
import { toListing } from "@/lib/listing";
import { expectedKind, findOption, matchesQuery, options } from "@/lib/parts";
import { presets } from "@/lib/presets";
import { readBuild, writeBuild } from "@/lib/share";
import { toCsv } from "@/lib/format";
import type { Listing, ShopResult } from "@/lib/types";

const listing = (shop: string, title: string, price: number, inStock: boolean | null = true): Listing =>
  toListing({ shop, title, price, inStock, url: `https://${shop}/${title}` })[0];
const answer = (...listings: Listing[]): ShopResult[] => [{ shop: "x", ok: true, checkedAt: "", listings }];

describe("compatibility", () => {
  it("only offers boards and memory that fit the processor", () => {
    const boards = fittingOptions("motherboard", options.motherboard, { cpu: "ryzen-5-am5" });
    expect(boards.map(({ id }) => id)).toContain("b650");
    expect(boards.map(({ id }) => id)).not.toContain("b550");
    expect(fittingOptions("ram", options.ram, { cpu: "ryzen-5-am4" }).every(({ id }) => id.startsWith("ddr4"))).toBe(true);
  });

  it("removes parts that no longer fit", () => {
    expect(repair({ cpu: "ryzen-5-am4", motherboard: "b650", ram: "ddr5-16gb", gpu: "rtx-5060" })).toEqual({ cpu: "ryzen-5-am4", gpu: "rtx-5060" });
  });

  it("separates the DDR4 and DDR5 version of the same board", () => {
    const results: PartResults = { motherboard: answer(listing("a.lk", "MSI PRO B760M-E DDR4", 1), listing("a.lk", "MSI PRO B760M-E DDR5", 2), listing("a.lk", "ASUS B760M-K", 3)) };
    expect(listingsFor("motherboard", results, { ram: "ddr5-16gb" }).map(({ price }) => price)).toEqual([2, 3]);
  });

  it("accepts only the exact part", () => {
    const am5 = findOption("cpu", "ryzen-5-am5")!;
    expect(am5.accepts(listing("a.lk", "AMD RYZEN 5 2600 TRAY PROCESSOR", 1))).toBe(false);
    expect(am5.accepts(listing("a.lk", "AMD Ryzen 5 7500F", 1))).toBe(true);
    const card = findOption("gpu", "rtx-5060")!;
    expect(card.accepts(listing("a.lk", "MSI RTX 5060 Ti SHADOW", 1))).toBe(false);
    expect(card.accepts(listing("a.lk", "Lenovo LOQ Ryzen 7 RTX 5060 512GB SSD", 1))).toBe(false);
  });

  it("has no id twice", () => {
    const ids = Object.entries(options).filter(([key]) => key !== "storage2").flatMap(([, list]) => list.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("picks", () => {
  const results: PartResults = {
    cpu: answer(
      listing("a.lk", "Intel Core i5-12400 (Pc Biuld Only)", 5400),
      listing("b.lk", "Intel Core i5-12400F", 51500, null),
      listing("a.lk", "INTEL CORE I5-12400 (1 YEAR WARRANTY)", 55000),
      listing("b.lk", "INTEL CORE I5 14400 (3 YEARS WARRANTY)", 58000),
      listing("a.lk", "Intel Core i5-12600K", 50000, false),
    ),
    ram: answer(listing("b.lk", "ADATA 16GB DDR5 DESKTOP MEMORY", 80000), listing("a.lk", "TEAM 16GB DDR5", 85000)),
  };

  it("takes the cheapest part that can really be bought", () => {
    expect(total(pick("cheapest", results, {}))).toBe(55000 + 80000);
  });
  it("finds the longest warranty", () => expect(pick("warranty", results, {}).cpu?.price).toBe(58000));
  it("finds the best single shop", () => {
    const picks = pick("one-shop", results, {});
    expect(new Set(Object.values(picks).map(({ shop }) => shop)).size).toBe(1);
    expect(total(picks)).toBe(58000 + 80000);
  });
  it("shows sold out parts only if there is nothing else", () => {
    expect(pick("cheapest", { gpu: answer(listing("a.lk", "RTX 5060", 100, false)) }, {}).gpu?.price).toBe(100);
  });
  it("notices prices that must be a mistake", () => {
    const all = [5400, 51000, 55000, 58000].map((price) => listing("a.lk", "Intel Core i5-12400", price));
    expect(all.map((item) => looksWrong(item, all))).toEqual([true, false, false, false]);
  });
});

describe("hints", () => {
  it("warns about a weak power supply and a missing cooler", () => {
    const picks = { cpu: listing("a.lk", "AMD Ryzen 5 7500F TRAY PROCESSOR", 1) };
    const parts = checkBuild({ cpu: "ryzen-5-am5", gpu: "rtx-5080", psu: "psu-650w" }, picks).map(({ part }) => part);
    expect(parts).toEqual(["psu", "cooler"]);
    expect(checkBuild({ cpu: "ryzen-5-am5" }, picks).map(({ part }) => part)).toContain("gpu");
  });
});

describe("free search", () => {
  it("needs every word, in any order", () => {
    expect(matchesQuery("16gb ddr5", "ADATA DDR5 16 GB 5600MHZ")).toBe(true);
    expect(matchesQuery("16gb ddr5", "ADATA DDR4 16GB")).toBe(false);
    expect(matchesQuery("rtx 5060", "MSI RTX 5060 Ti")).toBe(false);
  });
  it("knows what is probably meant", () => {
    expect(["rtx 5060", "ryzen 7 9800x3d", "16gb ddr5", "keyboard"].map(expectedKind)).toEqual(["gpu", "cpu", "ram", null]);
  });
});

describe("sharing", () => {
  it("keeps a build in the address", () => {
    const build = { cpu: "ryzen-5-am5", motherboard: "b650", storage: "nvme-1tb" };
    expect(readBuild(`?${writeBuild(build)}`)).toEqual(build);
    expect(readBuild("?cpu=nonsense&gpu=rtx-5060")).toEqual({ gpu: "rtx-5060" });
  });
  it("writes tables that open safely in Excel", () => {
    expect(toCsv([listing("nanotek.lk", '=SUM(A1), 27" cable', 5)])).toContain(`"'=SUM(A1), 27"" cable"`);
  });
});

describe("ready lists", () => {
  it.each(presets)("$name only has parts that exist and fit together", ({ selections }) => {
    expect(readBuild(writeBuild(selections))).toEqual(selections);
    expect(checkBuild(selections, {})).toEqual([]);
  });
});
