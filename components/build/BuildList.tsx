"use client";

import { Check, Copy, Link2, MessageCircle, Table, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { Facts, ShopLink } from "@/components/ui/Offer";
import { Hint, Picks, Selections, Strategy, total } from "@/lib/build";
import { download, formatPrice, toCsv } from "@/lib/format";
import { findOption, PartKey, partKeys, partNames } from "@/lib/parts";
import { toText } from "@/lib/share";
import { shopName } from "@/lib/shops";

export const strategies: Record<Strategy, { name: string; detail: string }> = {
  cheapest: { name: "Cheapest", detail: "Lowest price in stock for each part" },
  warranty: { name: "Longest warranty", detail: "Best cover first, then price" },
  "one-shop": { name: "One shop", detail: "Everything from the shop that has most of it" },
};

interface Props {
  selections: Selections;
  picks: Picks;
  offers: Record<Strategy, Picks>;
  strategy: Strategy | null; // null: the visitor picked something else
  hints: Hint[];
  onStrategy: (strategy: Strategy) => void;
  onOpen: (part: PartKey) => void;
}

/** The finished shopping list below the board. */
export function BuildList({ selections, picks, offers, strategy, hints, onStrategy, onOpen }: Props) {
  const [copied, setCopied] = useState<"list" | "link">();
  const chosen = partKeys.filter((part) => selections[part]);
  const shops = Map.groupBy(Object.values(picks), ({ shop }) => shop);

  async function copy(what: "list" | "link") {
    const link = window.location.href;
    await navigator.clipboard.writeText(what === "link" ? link : toText(selections, picks, link));
    setCopied(what);
    setTimeout(() => setCopied(undefined), 2000);
  }
  const send = () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(toText(selections, picks, window.location.href))}`, "_blank", "noopener");

  const action = "flex items-center gap-2 rounded-lg border border-line bg-sheet px-3.5 py-2.5 text-sm font-semibold hover:border-ink";

  return (
    <section aria-labelledby="list" className="mt-10">
      <h2 id="list" className="wide text-2xl font-extrabold sm:text-3xl">Your shopping list</h2>

      <div role="group" aria-label="How to choose the offers" className="mt-4 grid gap-2 sm:grid-cols-3 sm:gap-3">
        {(Object.keys(strategies) as Strategy[]).map((key) => {
          const found = Object.keys(offers[key]).length;
          return (
            <button
              key={key}
              aria-pressed={strategy === key}
              onClick={() => onStrategy(key)}
              className="flex items-center justify-between gap-3 rounded-xl border-2 border-transparent bg-sheet px-4 py-3 text-left hover:border-line aria-pressed:border-ink sm:flex-col sm:items-start"
            >
              <span>
                <span className="block font-bold">{strategies[key].name}</span>
                <span className="block text-[0.8125rem] leading-snug text-soft">{strategies[key].detail}</span>
              </span>
              <span className="text-right whitespace-nowrap tabular-nums sm:text-left">
                <span className="block text-lg font-bold">{formatPrice(total(offers[key]))}</span>
                <span className="block text-[0.8125rem] text-soft">{found} of {chosen.length} parts</span>
              </span>
            </button>
          );
        })}
      </div>

      {hints.map(({ part, text }) => (
        <button key={text} onClick={() => onOpen(part)} className="mt-3 flex w-full items-center gap-3 rounded-xl bg-marker px-4 py-3 text-left text-sm font-medium text-chip">
          <TriangleAlert size={18} className="shrink-0" aria-hidden />
          <span className="flex-1">{text}</span>
          <span className="shrink-0 font-bold underline">{partNames[part]}</span>
        </button>
      ))}

      <div className="mt-3 rounded-xl bg-sheet">
        <ul className="divide-y divide-line">
          {chosen.map((part) => {
            const listing = picks[part];
            return (
              <li key={part} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 px-4 py-3 md:grid-cols-[9rem_1fr_auto_auto]">
                <button onClick={() => onOpen(part)} className="col-span-3 justify-self-start text-[0.8125rem] font-semibold text-soft hover:text-ink hover:underline md:col-span-1 md:text-sm">
                  {partNames[part]}
                </button>
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-medium">{listing?.title ?? findOption(part, selections[part])?.label}</span>
                  {listing ? <Facts listing={listing} /> : <span className="text-[0.8125rem] text-soft">No offer found so far</span>}
                </span>
                <span className="text-right font-bold whitespace-nowrap tabular-nums">{listing ? formatPrice(listing.price) : "–"}</span>
                {listing ? <ShopLink listing={listing} /> : <span className="size-9" />}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink p-4">
          <p className="text-sm text-soft tabular-nums">
            {[...shops].sort((a, b) => b[1].length - a[1].length).map(([shop, listings]) => (
              <span key={shop} className="block">
                <b className="font-semibold text-ink">{shopName(shop)}</b>: {listings.length} {listings.length === 1 ? "part" : "parts"}, {formatPrice(listings.reduce((sum, { price }) => sum + price, 0))}
              </span>
            ))}
          </p>
          <p className="ml-auto text-right">
            <span className="block text-sm text-soft">Total, without delivery</span>
            <span className="wide marked text-3xl font-extrabold tabular-nums">{formatPrice(total(picks))}</span>
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => copy("list")} className={action}>
          {copied === "list" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied === "list" ? "Copied" : "Copy list"}
        </button>
        <button onClick={() => copy("link")} className={action}>
          {copied === "link" ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />} {copied === "link" ? "Copied" : "Copy link to this build"}
        </button>
        <button onClick={send} className={action}><MessageCircle size={16} aria-hidden /> Send with WhatsApp</button>
        <button onClick={() => download(toCsv(Object.values(picks)), "my-pc.csv", "text/csv")} className={action}><Table size={16} aria-hidden /> Save for Excel</button>
      </div>
    </section>
  );
}
