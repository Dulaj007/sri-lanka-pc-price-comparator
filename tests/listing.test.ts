import { describe, expect, it } from "vitest";

import {
  cleanTitle, parsePrice, parseWarranty, readChipset, readDrive, readGraphics, readKind, readMemorySize, readMemoryType, readProcessor, toListing,
} from "@/lib/listing";
import type { Kind } from "@/lib/types";

// Real titles from the shops, with their category if the shop has one
const titles: [Kind, string, string?][] = [
  ["cpu", "AMD RYZEN 5 2600 BRAND NEW DESKTOP TRAY PROCESSOR ( 01 year warranty )"],
  ["cpu", "Cpu Amd Ryzen 5-5500 3.6ghz Bulk (3y)"],
  ["cpu", "AMD Ryzen 5 5600X WITHOUT BOX/FAN (Pc Biuld Only)"],
  ["cpu", "AMD Ryzen 5 3400G Desktop Processors With Wraith Spire Cooler"],
  ["cpu", "Intel Core I5-12400F Processor 18MB Cache, 2.50 GHz Up To 4.40 GHz"],
  ["motherboard", "MSI PRO B760M-E DDR4"],
  ["motherboard", "GIGABYTE B760M E DDR5 ULTRA DURABLE MOTHERBOARD"],
  ["psu", "ANTEC ATOM B650 650W 80 PULS BRONZE POWER SUPPLY (3 YEARS WARRANTY)"],
  ["psu", "Power Supply Antec Atom B650 Bronze"],
  ["psu", "MSI MPG A650GF 650W 80+ GOLD CERTIFIED FULLY MODULAR"],
  ["ram", "Corsair Vengeance RGB RS 16GB (1X16GB) DDR4 3200MHZ C16 Memory"],
  ["ram", "TRANSCEND 16GB DDR5 5600MHZ DESKTOP(JM5600ALE-16G)"],
  ["other", "TEAM Elite DDR5 16GB 5600MHz Laptop RAM (05 years warranty)"],
  ["other", "N/B Ram Kingston 16gb Ddr5 5600 Fury (3y"],
  ["other", "ADATA 16GB DDR5 4800MHZ SO DIMM LAPTOP RAM"],
  ["gpu", "GIGABYTE GeForce RTX 5060 EAGLE MAX OC 8GB GRAPHIC CARD (3 YEARS WARRANTY)", "Graphic Cards Components"],
  ["gpu", "Vga Card Asus Dual Rtx5060 8gb D7 A"],
  ["gpu", "MSI GeForce RTX 5060 8G SHADOW 2X OC", "Graphics Card"],
  ["laptop", "ASUS TUF GAMING A16 FA608UM RYZEN 7 RTX 5060", "Laptop"],
  ["laptop", "Lenovo LOQ 15AHP11 AMD Ryzen 7 250 | RTX 5060, 8GB GDDR6 | 16GB DDR5 5600MHz | 512GB M.2 NVMe SSD"],
  ["laptop", "Laptop Asus E1504f R3/8g/512g/W11h (2y)"],
  ["laptop", "Chuwi Rzbook plus AMD Ryzen 5 3450U"],
  ["desktop", "AMD Ryzen 5 7600X AM5 Mid-Range Gaming PC Build (RTX 5060 8GB)", "Brand New Builds"],
  ["desktop", "AMD RYZEN 5 5600GT BRAND NEW DESKTOP PC"],
  ["storage", "Kingston NV2 PCIe 4.0 1TB M.2 NVME Solid State Drive"],
  ["storage", "Seagate SkyHawk 1TB Surveillance Hard Drive"],
  ["other", "TECHNO NVMe Enclosure USB 3.1 / TYPE-C"],
  ["other", "SEAGATE 1TB LAPTOP HARD DISK"],
  ["cooler", "MSI MAG CORELIQUID A13 240MM CPU Liquid Cooler"],
  ["cooler", "Jungle Leopard K200 CPU Cooler BLACK"],
  ["case", "MSI MAG FORGE 321R ARGB MID-TOWER BRAND NEW CASE ( 2 Years Warranty )"],
  ["case", "Casing Asus Gx601 Rog Strix Black"],
  ["other", "WHITE RGB CASING FAN"],
  ["other", "ARCTIC P12 PRO REVERSE ARGB 120MM CASE FAN (6 YEARS WARRANTY)"],
  ["other", "EMARK EW2427SH 23.8″ FHD 144 Monitor", "laptops monitors"],
];

describe("kind of a listing", () => {
  it.each(titles)("%s: %s", (kind, title, category) => expect(readKind(title, category)).toBe(kind));
});

describe("facts in a title", () => {
  it("finds the socket of a processor", () => {
    expect(readProcessor("AMD RYZEN 5 2600 TRAY")).toEqual({ family: "ryzen 5", socket: "am4" });
    expect(readProcessor("Cpu Amd Ryzen 7-9850x3d Bulk")).toEqual({ family: "ryzen 7", socket: "am5" });
    expect(readProcessor("AMD Ryzen 5 8400F")).toEqual({ family: "ryzen 5", socket: "am5" });
    expect(readProcessor("INTEL CORE I5 14600K")).toEqual({ family: "core i5", socket: "lga1700" });
    expect(readProcessor("Intel Core i3-10105")).toEqual({ family: "core i3", socket: "lga1200" });
    expect(readProcessor("Intel Core Ultra 7 265K Processor")).toEqual({ family: "core ultra 7", socket: "lga1851" });
    expect(readProcessor("ASUS ROG STRIX INTEL CORE I7 14650HX")).toBeNull();
  });

  it("keeps versions of a graphics card apart", () => {
    expect(readGraphics("MSI RTX 5060TI SHADOW")).toBe("rtx 5060 ti");
    expect(readGraphics("GIGABYTE GeForce RTX 5060 EAGLE MAX")).toBe("rtx 5060");
    expect(readGraphics("RTX 4070 Ti Super GAMING X")).toBe("rtx 4070 ti super");
    expect(readGraphics("ASROCK AMD RADEON™ RX 9070 XT CHALLENGER")).toBe("rx 9070 xt");
  });

  it("finds chipset, memory and drives", () => {
    expect(readChipset("ASUS ROG STRIX B650E-F GAMING WI-FI")).toBe("b650");
    expect(readMemoryType("GIGABYTE B760M K D4")).toBe("ddr4");
    expect(readMemoryType("ASUS Dual RTX 5060 8GB GDDR7")).toBeNull();
    expect(readMemorySize("CORSAIR Vengeance RGB DDR5 16GB (2x8GB)")).toBe(16);
    expect(readMemorySize("G.SKILL 32GB (16GBX2) DDR4")).toBe(32);
    expect(readDrive("ADATA Ultimate SU650 512GB SSD")).toEqual({ type: "sata", size: 480 });
    expect(readDrive("MSI SPATIUM M480 1TB PCIe 4.0 NVMe M.2")).toEqual({ type: "nvme", size: 960 });
    expect(readDrive("WESTERN DIGITAL BLUE 1TB HARD DISK")).toEqual({ type: "hdd", size: 960 });
  });

  it("reads prices and warranties in all spellings", () => {
    expect(["Rs. 235,000.00", "Rs.28,000.00", "LKR 16,000.00", "205,000 LKR", "රු102,000"].map(parsePrice)).toEqual([235000, 28000, 16000, 205000, 102000]);
    expect(parsePrice("Call for price")).toBeNull();
    expect(["(3 YEARS WARRANTY)", "( 03 Years Warranty )", "6 Months Warranty", "(2y)", "Fury (3y"].map(parseWarranty)).toEqual([36, 36, 6, 24, 36]);
    expect(parseWarranty("Kingston 16GB")).toBeUndefined();
  });

  it("cleans titles", () => {
    expect(cleanTitle("AMD RYZEN 5 2600 BRAND NEW DESKTOP TRAY PROCESSOR ( 01 year warranty )")).toBe("AMD RYZEN 5 2600 DESKTOP TRAY PROCESSOR");
    expect(cleanTitle("casing fans &#8211; 4 pro &amp; more")).toBe("casing fans – 4 pro & more");
  });
});

describe("listings", () => {
  const raw = { shop: "a.lk", url: "https://a.lk/1", price: 1000, inStock: true };

  it("leaves out used items and items without a price", () => {
    expect(toListing({ ...raw, title: "RTX 3060 (USED ITEM)" })).toEqual([]);
    expect(toListing({ ...raw, title: "SEAGATE 1TB REPUBLISH HARD DISK" })).toEqual([]);
    expect(toListing({ ...raw, title: "RTX 3060", price: null })).toEqual([]);
  });

  it("marks offers that are not a normal new part", () => {
    expect(toListing({ ...raw, title: "Ryzen 5 5600X (Pc Biuld Only)" })[0].note).toBe("build-only");
    expect(toListing({ ...raw, title: "RTX 5060 Ti ( display unit )" })[0].note).toBe("display-unit");
  });

  it("only keeps an old price that is higher", () => {
    expect(toListing({ ...raw, title: "RTX 5060", oldPrice: 1200 })[0].oldPrice).toBe(1200);
    expect(toListing({ ...raw, title: "RTX 5060", oldPrice: 1000 })[0].oldPrice).toBeUndefined();
  });
});
