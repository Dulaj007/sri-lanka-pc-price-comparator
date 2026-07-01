import type { Kind, Listing, MemoryType, Socket } from "./types";

/**
 * Shops only give a title and sometimes a category. Everything the app knows about a
 * part is read from there: what it is, which socket it needs, and its size.
 */

/** Lower case, single spaces, and "RTX5060TI" or "i5-14400F" split into words. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[_\-–—/|,;:•™®()[\]+]/g, " ")
    .replace(/\b(rtx|gtx|gt|rx)(\d)/g, "$1 $2")
    .replace(/\b((?:rtx|gtx|gt|rx) \d{3,4})(ti|super|xtx|xt|gre)/g, "$1 $2")
    .replace(/\bti(super)\b/g, "ti $1")
    .replace(/(\d)\s+(gb|tb|mhz|w|watts?|mm)\b/g, "$1$2")
    .replace(/(\d)(?:watts?)\b/g, "$1w")
    .replace(/\s+/g, " ")
    .trim();
}

/** Prices look like "Rs. 235,000.00", "Rs.28,000", "LKR 16,000.00" or "205,000 LKR". */
export function parsePrice(text: string): number | null {
  const match = text.match(/\d[\d,]*(\.\d+)?/);
  const price = match ? Number.parseFloat(match[0].replace(/,/g, "")) : 0;
  return price > 0 ? price : null;
}

/** "(3 YEARS WARRANTY)", "( 03 Years Warranty )", "6 months warranty" or "(2y)" in months. */
export function parseWarranty(title: string): number | undefined {
  const match =
    title.match(/(\d+)\s*-?\s*(year|yr|month|mo)s?\.?\s*(?:of\s*)?warranty/i) ??
    title.match(/warranty\s*:?\s*(\d+)\s*(year|yr|month|mo)/i) ??
    title.match(/\((\d+)\s*(years?|yrs?|y|months?|mo|m)(?:\)|$)/i); // Some titles are cut off after "(2y"
  if (!match) return undefined;
  const amount = Number.parseInt(match[1], 10);
  return /^y/i.test(match[2]) ? amount * 12 : amount;
}

const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

/** Removes what is shown in its own column, and characters the shop could not store. */
export function cleanTitle(title: string): string {
  return title
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&(\w+);/g, (all, name) => entities[name] ?? all)
    .replace(/\uFFFD/g, " ")
    .replace(/[([]\s*(?:brand new\s*)?\d+\s*-?\s*(?:years?|yrs?|y|months?|mo|m)\.?\s*(?:of\s*)?(?:warranty)?\s*(?:[)\]]|$)/gi, " ")
    .replace(/\bbrand new\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,)])/g, "$1")
    .replace(/[\s–—|-]+$/, "")
    .trim();
}

/** Shops also write "refublish" and "republish" when they mean refurbished. */
export const isUsed = (text: string) => /\b(used|second hand|2nd hand|refurb\w*|refub\w*|republish\w*|renewed|recertified)\b/i.test(text);

export interface Processor {
  family: string; // "ryzen 5", "core i5", "core ultra 7", "athlon", "pentium", "celeron"
  socket?: Socket;
}

const intelSocket = (model: number): Socket | undefined =>
  model >= 12000 ? "lga1700" : model >= 10000 ? "lga1200" : model >= 6000 ? "lga1151" : undefined;

/** Desktop processors only. Mobile ones end in U, H, HX and so on, and do not match. */
export function readProcessor(title: string): Processor | null {
  const text = normalize(title);
  const ryzen = text.match(/\bryzen ?([3579]) ?(?:pro )?(\d)\d{3}(?:x3d2?|xt|x|gt|ge|g|f|e)?\b/);
  if (ryzen) return { family: `ryzen ${ryzen[1]}`, socket: Number(ryzen[2]) >= 7 ? "am5" : "am4" };
  const ultra = text.match(/\bultra ?([579]) ?(\d)\d{2}(?:kf|k|f|t| ?plus)?\b/);
  if (ultra) return { family: `core ultra ${ultra[1]}`, socket: ultra[2] === "2" ? "lga1851" : undefined };
  const core = text.match(/\bi([3579]) ?(\d{4,5})(?:kf|ks|k|f|t|s)?\b/);
  if (core) return { family: `core i${core[1]}`, socket: intelSocket(Number(core[2])) };
  if (/\bathlon\b/.test(text)) return { family: "athlon", socket: "am4" };
  const small = text.match(/\b(pentium|celeron)\b.*?\bg ?(\d)\d{3}t?\b/);
  if (small) {
    const generation = Number(small[2]);
    const socket = small[1] === "pentium" ? generation >= 7 ? "lga1700" : generation === 6 ? "lga1200" : "lga1151" : generation >= 6 ? "lga1700" : generation === 5 ? "lga1200" : "lga1151";
    return { family: small[1], socket };
  }
  return null;
}

/** "rtx 5060 ti". Every version is its own card, so a 5060 Ti is never an answer to "5060". */
export function readGraphics(title: string): string | null {
  const match = normalize(title).match(/\b(rtx|gtx|gt|rx|arc) ?([ab]?\d{3,4})(?: (ti super|ti|super|xtx|xt|gre)\b)?/);
  return match ? [match[1], match[2], match[3]].filter(Boolean).join(" ") : null;
}

const chipsets = /\b([abhxz])(\d{3})(?:mx?|i|e|a)?\b/;
const boardChipsets = new Set("a320 b350 b450 x470 a520 b550 x570 a620 b650 x670 b840 b850 x870 h110 b250 h310 b360 b365 z370 z390 h410 b460 h470 z490 h510 b560 z590 h610 b660 b760 z690 z790 h810 b860 z890".split(" "));

/** "b650" */
export function readChipset(title: string): string | null {
  const words = normalize(title).split(" ");
  for (const word of words) {
    const match = word.match(chipsets);
    if (match && boardChipsets.has(match[1] + match[2])) return match[1] + match[2];
  }
  return null;
}

/** Boards write "D4" for the DDR4 version. */
export function readMemoryType(title: string): MemoryType | null {
  const match = normalize(title).match(/(?:^|[^g])ddr ?([345])|\bd([45])\b/);
  return match ? (`ddr${match[1] ?? match[2]}` as MemoryType) : null;
}

/** Gigabytes of the whole kit: "2x8GB", "(16GB x 2)" or "32GB". */
export function readMemorySize(title: string): number | null {
  const text = normalize(title);
  const kit = text.match(/\b(\d) ?(?:x|\*) ?(\d{1,2})gb/) ?? text.match(/\b(\d{1,2})gb ?(?:x|\*) ?(\d)\b/);
  if (kit) return Number(kit[1]) * Number(kit[2]);
  const sizes = [...text.matchAll(/\b(\d{1,3})gb/g)].map((match) => Number(match[1]));
  return sizes.length ? Math.max(...sizes) : null;
}

/** Drives are sold as 480, 500 or 512 GB. They count as the same size here. */
const driveSizes: [number, number][] = [[120, 128], [240, 256], [480, 512], [960, 1024], [1920, 2048], [3840, 4096], [7680, 8192]];

export function readDrive(title: string): { type: "hdd" | "sata" | "nvme"; size: number } | null {
  const text = normalize(title);
  const match = text.match(/\b(\d{1,4}(?:\.\d+)?) ?(tb|gb)\b/);
  if (!match) return null;
  const gigabytes = Number(match[1]) * (match[2] === "tb" ? 1000 : 1);
  const size = driveSizes.find(([from, to]) => gigabytes >= from && gigabytes <= to)?.[0];
  if (!size) return null;
  const isDisk = /\bhdd\b|hard (disk|drive)|\b(5400|7200) ?rpm|barracuda|surveillance|skyhawk|purple/.test(text) && !/\bssd\b|nvme/.test(text);
  if (isDisk) return { type: "hdd", size };
  if (/nvme|gen ?[345]|pcie|\bm\.?2\b(?!.*\bsata\b)/.test(text)) return { type: "nvme", size };
  return /\bssd\b|solid state/.test(text) ? { type: "sata", size } : null;
}

export function readWatts(title: string): number | null {
  const match = normalize(title).match(/\b(\d{3,4})w\b/);
  return match ? Number(match[1]) : null;
}

const accessory =
  /\b(cable|riser|adapt[eo]r|enclosure|caddy|bracket|holder|sticker|backplate|charger|dock|hub|card reader|heatsink|sleeve|bag|mouse|keyboard|headset|speaker|monitor|ups|power ?bank|thermal|paste|extension|converter|splitter|testers?|capture|waterblock)\b/;
const laptop =
  /\b(laptop|notebook|macbook|vivobook|zenbook|ideapad|thinkpad|thinkbook|rzbook|corebook|elitebook|probook|inspiron|vostro|latitude|pavilion|victus|aspire|legion|loq|cyborg|katana|alienware)\b/;
const desktop =
  /\b(gaming|office|custom|desktop|mini|tower) pc\b|\b(pc|gaming|esports|office) build\b|desktop computer|all in one|ideacentre|optiplex|mini pc|workstation|pre ?built/;
const anyProcessor = /\bryzen (ai )?[3579]\b|\bcore (ultra |i)?[3579]\b|\bi[3579] ?\d{4}|\bultra [579]\b|celeron|pentium|\bn\d{3}\b/;

// Checked early: some power supplies are named like a chipset ("Antec Atom B650")
const isPowerSupply = (text: string) =>
  /\b(power supply|psu|smps)\b/.test(text) ? !/\b(case|casing|chassis|with \d+w)\b/.test(text) : /\b\d{3,4}w\b/.test(text) && /80 ?(p\w+s|\+)|bronze|platinum|modular/.test(text) && !/\bcase\b|casing/.test(text);

/** The same order as a person would look at it: whole computers first, then small things, then parts. */
export function readKind(title: string, category = ""): Kind {
  const text = normalize(title).replace(/pc b\w{2,3}ld only/, "");
  const shelf = normalize(category);
  const processor = readProcessor(title);

  if (/\b(so ?dimm|laptop|notebook) (ram|memory|ddr\d|ssd|hdd|hard|cool\w*|stand|bag|charger|adapt\w+)\b|\bso ?dimm\b|\bn b ram\b|\blaptop\b.*\b(ram|memory)\b/.test(text)) return "other";
  if (/\bmonitors?\b/.test(text)) return "other";
  if (laptop.test(text) || /\blaptops?\b|notebook/.test(shelf)) return "laptop";
  if (desktop.test(text) || /\b(desktop (computers?|pcs?)|gaming pcs?|builds?|all in one|mini pcs?)\b/.test(shelf)) return "desktop";
  // A processor together with a drive, a display or Windows is a complete computer
  if (anyProcessor.test(text) && (/\bssd\b|nvme|windows|\bfhd\b|ips display|\b1[3-8](\.\d)? ?inch/.test(text) || readGraphics(title))) return "laptop";
  if (/\b(cpu|air|liquid|water|aio|tower|processor) ?cool\w*|\bcooler\b|liquid freezer|\baio\b/.test(text) && !processor && !readGraphics(title) && !/\bcase\b|casing|chassis|\bfans?\b(?!.*cooler)/.test(text)) return "cooler";
  if (accessory.test(text) && !/\b(modular|motherboard|graphics? card)\b/.test(text)) return "other";
  if (isPowerSupply(text)) return "psu";
  if (/\b(case|casing|chassis)\b/.test(text)) return /\b(case|casing|chassis) fans?\b|\bfan (hub|kit)\b|\breverse\b|\bphone\b/.test(text) ? "other" : "case";
  if (readChipset(title) && !processor) return "motherboard";
  if (/motherboard|mainboard/.test(text)) return "motherboard";
  if (readGraphics(title) && !processor) return "gpu";
  if (processor) return "cpu";
  if (readDrive(title) && !/\b(external|portable|flash|pen ?drive|micro ?sd|memory card|usb)\b/.test(text)) return "storage";
  if (readMemoryType(title) && readMemorySize(title)) return "ram";
  return "other";
}

/** Offers that are real, but not a normal new part to order. */
function readNote(title: string): Listing["note"] {
  if (/pc\s*b\w{2,3}ld\s*only|only (for|with) (a )?(pc|full) (build|set)/i.test(title)) return "build-only";
  return /display (unit|item|piece)|open box/i.test(title) ? "display-unit" : undefined;
}

type RawListing = { shop: string; title: string; url: string; price: number | null; oldPrice?: number | null; inStock: boolean | null; category?: string };

/** Turns what a shop says into a listing. Used items and entries without a price are left out. */
export function toListing({ shop, title, url, price, oldPrice, inStock, category = "" }: RawListing): Listing[] {
  if (!title || !url || !price || isUsed(title) || isUsed(category)) return [];
  const clean = cleanTitle(title);
  const note = readNote(title);
  return [
    {
      shop,
      title: clean,
      price,
      ...(oldPrice && oldPrice > price ? { oldPrice } : {}),
      url,
      inStock,
      warrantyMonths: parseWarranty(title),
      kind: readKind(clean, category),
      ...(note ? { note } : {}),
    },
  ];
}
