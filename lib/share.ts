import { repair, Selections, Picks, total } from "./build";
import { findOption, PartKey, partKeys, partNames } from "./parts";
import { formatPrice } from "./format";
import { shopName } from "./shops";

/** The build is kept in the address, so the address is all that is needed to share it. */
export function readBuild(search: string): Selections {
  const params = new URLSearchParams(search);
  const selections: Selections = {};
  for (const key of partKeys) {
    const id = params.get(key) ?? undefined;
    if (findOption(key, id)) selections[key] = id;
  }
  return repair(selections);
}

export function writeBuild(selections: Selections): string {
  const entries = partKeys.flatMap((key): [PartKey, string][] => (selections[key] ? [[key, selections[key]]] : []));
  return new URLSearchParams(entries).toString();
}

/** A list for a chat or an email. */
export function toText(selections: Selections, picks: Picks, link: string): string {
  const lines = partKeys.flatMap((key) => {
    const option = findOption(key, selections[key]);
    if (!option) return [];
    const listing = picks[key];
    return [listing ? `${partNames[key]}: ${listing.title}\n${formatPrice(listing.price)} at ${shopName(listing.shop)}\n${listing.url}` : `${partNames[key]}: ${option.label}, not found`];
  });
  return [`My PC: ${formatPrice(total(picks))}`, ...lines, `Check today's prices: ${link}`].join("\n\n");
}
