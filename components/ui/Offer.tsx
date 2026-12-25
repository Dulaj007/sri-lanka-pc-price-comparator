import { ArrowUpRight } from "lucide-react";

import { formatPrice, formatWarranty } from "@/lib/format";
import { shopName } from "@/lib/shops";
import type { Listing } from "@/lib/types";

/** Shop, stock and warranty in one line. */
export function Facts({ listing }: { listing: Listing }) {
  const { inStock, warrantyMonths, note } = listing;
  return (
    <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[0.8125rem] text-soft">
      <span className="font-semibold text-ink">{shopName(listing.shop)}</span>
      {inStock === true && <span className="font-medium text-stock">In stock</span>}
      {inStock === false && <span className="text-danger">Sold out</span>}
      {inStock === null && <span>Ask for stock</span>}
      {warrantyMonths ? <span>{formatWarranty(warrantyMonths)} warranty</span> : null}
      {note === "build-only" && <span className="font-medium text-danger">Only with a complete PC</span>}
      {note === "display-unit" && <span className="font-medium text-danger">Display unit</span>}
    </span>
  );
}

export function Price({ listing, best }: { listing: Listing; best?: boolean }) {
  return (
    <span className="flex flex-col items-end whitespace-nowrap tabular-nums">
      <span className={`font-bold ${best ? "marked" : ""}`}>{formatPrice(listing.price)}</span>
      {listing.oldPrice && <s className="text-xs text-soft">{formatPrice(listing.oldPrice)}</s>}
    </span>
  );
}

export function ShopLink({ listing }: { listing: Listing }) {
  return (
    <a
      href={listing.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`Open at ${shopName(listing.shop)}`}
      className="grid size-9 shrink-0 place-items-center rounded-lg text-soft transition-colors hover:bg-ink hover:text-sheet"
    >
      <ArrowUpRight size={18} aria-hidden />
      <span className="sr-only">Open {listing.title} at {shopName(listing.shop)}</span>
    </a>
  );
}
