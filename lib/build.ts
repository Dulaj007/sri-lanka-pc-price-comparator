import { readMemoryType } from "./listing";
import { findOption, Option, PartKey, partKeys, sockets } from "./parts";
import type { Listing, ShopResult } from "./types";

export type Selections = Partial<Record<PartKey, string>>; // Option ids

/** Everything that is found so far for one part, from all shops. */
export type PartResults = Partial<Record<PartKey, ShopResult[]>>;

export type Strategy = "cheapest" | "warranty" | "one-shop";

/** Boards and memory that fit to what is already chosen. */
export function fittingOptions(key: PartKey, all: Option[], selections: Selections): Option[] {
  const socket = findOption("cpu", selections.cpu)?.socket;
  if (!socket) return all;
  if (key === "motherboard") return all.filter((option) => option.socket === socket);
  if (key === "ram") return all.filter((option) => option.memory?.some((type) => sockets[socket].memory.includes(type)));
  return all;
}

/** Removes a board or memory that does not fit to a new processor. */
export function repair(selections: Selections): Selections {
  const next = { ...selections };
  for (const key of ["motherboard", "ram"] as const) {
    const option = findOption(key, next[key]);
    if (option && !fittingOptions(key, [option], next).length) delete next[key];
  }
  return next;
}

/** Some boards exist for DDR4 and for DDR5. Only the version for the chosen memory fits. */
export function fits(key: PartKey, listing: Listing, selections: Selections): boolean {
  if (key !== "motherboard") return true;
  const wanted = findOption("ram", selections.ram)?.memory?.[0];
  const found = readMemoryType(listing.title);
  return !wanted || !found || wanted === found;
}

export function listingsFor(key: PartKey, results: PartResults, selections: Selections): Listing[] {
  return (results[key] ?? [])
    .flatMap(({ listings }) => listings)
    .filter((listing) => fits(key, listing, selections))
    .sort((a, b) => a.price - b.price);
}

const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

/** A price far below all others is mostly a typing mistake of the shop. */
export function looksWrong(listing: Listing, all: Listing[]): boolean {
  return all.length >= 4 && listing.price < median(all.map(({ price }) => price)) * 0.25;
}

/** What can be picked without asking: new, in stock and with a believable price. */
function reliable(listings: Listing[]): Listing[] {
  const normal = listings.filter((listing) => !listing.note && !looksWrong(listing, listings));
  const inStock = normal.filter(({ inStock: stock }) => stock === true);
  if (inStock.length) return inStock;
  // Next best: the shop does not say. Last: sold out, so there is at least a price
  const unknown = normal.filter(({ inStock: stock }) => stock === null);
  return unknown.length ? unknown : normal;
}

const cheapest = (listings: Listing[]): Listing | undefined => listings.toSorted((a, b) => a.price - b.price)[0];

const longestWarranty = (listings: Listing[]): Listing | undefined =>
  listings.toSorted((a, b) => (b.warrantyMonths ?? 0) - (a.warrantyMonths ?? 0) || a.price - b.price)[0];

export type Picks = Partial<Record<PartKey, Listing>>;

/** The shop that has the most parts, and the lowest total among those. */
function fromOneShop(parts: [PartKey, Listing[]][]): Picks {
  const shops = new Set(parts.flatMap(([, listings]) => listings.map(({ shop }) => shop)));
  const offers = [...shops].map((shop) => {
    const picks: Picks = {};
    for (const [key, listings] of parts) {
      const best = cheapest(listings.filter((listing) => listing.shop === shop && listing.inStock !== false));
      if (best) picks[key] = best;
    }
    return picks;
  });
  return offers.sort((a, b) => Object.keys(b).length - Object.keys(a).length || total(a) - total(b))[0] ?? {};
}

export function pick(strategy: Strategy, results: PartResults, selections: Selections): Picks {
  const parts = partKeys
    .map((key): [PartKey, Listing[]] => [key, reliable(listingsFor(key, results, selections))])
    .filter(([, listings]) => listings.length);
  if (strategy === "one-shop") return fromOneShop(parts);
  return Object.fromEntries(
    parts.map(([key, listings]) => [key, strategy === "warranty" ? longestWarranty(listings) : cheapest(listings)]),
  );
}

export const total = (picks: Picks) => Object.values(picks).reduce((sum, listing) => sum + listing.price, 0);

export interface Hint {
  part: PartKey;
  text: string;
}

/** Things that are easy to overlook when the parts come from different shops. */
export function checkBuild(selections: Selections, picks: Picks): Hint[] {
  const hints: Hint[] = [];
  const graphics = findOption("gpu", selections.gpu);
  const supply = findOption("psu", selections.psu);
  if (graphics?.watts && supply?.watts && supply.watts < graphics.watts) {
    hints.push({ part: "psu", text: `The ${graphics.label} is usually paired with at least ${graphics.watts} W.` });
  }
  if (picks.cpu && !selections.cooler && /tray|without box|with ?out box|bulk/i.test(picks.cpu.title)) {
    hints.push({ part: "cooler", text: "This processor comes without a cooler. Add one, or pick a boxed processor." });
  }
  if (selections.cpu && !selections.gpu && /f\b/i.test(picks.cpu?.title.match(/\b(?:i\d[- ]?)?\d{4,5}[a-z]*/i)?.[0] ?? "")) {
    hints.push({ part: "gpu", text: "This processor has no graphics of its own, so the PC needs a graphics card." });
  }
  return hints;
}
