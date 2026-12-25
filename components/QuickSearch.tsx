"use client";

import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, Table } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useState } from "react";

import { Facts, Price, ShopLink } from "@/components/ui/Offer";
import { ShopStatus } from "@/components/ui/ShopStatus";
import { looksWrong } from "@/lib/build";
import { download, formatPrice, toCsv } from "@/lib/format";
import { expectedKind } from "@/lib/parts";
import { isDone, usePrices } from "@/lib/prices";
import type { Kind } from "@/lib/types";

const kindNames: Record<Kind, string> = {
  cpu: "Processors", motherboard: "Motherboards", ram: "Memory", gpu: "Graphics cards", storage: "Drives", psu: "Power supplies",
  cooler: "Coolers", case: "Cases", laptop: "Laptops", desktop: "Complete PCs", other: "Other",
};
const examples = ["RTX 5070", "Ryzen 7 9800X3D", "32GB DDR5", "1TB NVMe", "B650", "750W"];

export function SearchForm({ query }: { query: string }) {
  return (
    <Form action="/search" role="search" className="flex items-center rounded-xl bg-sheet p-1.5 focus-within:ring-3 focus-within:ring-ink">
      <Search size={20} className="ml-3 shrink-0 text-soft" aria-hidden />
      <input
        key={query}
        name="q"
        type="search"
        required
        minLength={2}
        maxLength={80}
        defaultValue={query}
        autoFocus={!query}
        aria-label="Name of the part"
        placeholder="Name of a part, for example RTX 5070"
        className="w-full min-w-0 bg-transparent px-3 py-2.5 text-lg outline-none placeholder:text-soft"
      />
      <button className="rounded-lg bg-ink px-5 py-3 font-bold text-sheet hover:bg-stock">Search</button>
    </Form>
  );
}

export function QuickSearch({ query }: { query: string }) {
  return (
    <>
      <SearchForm query={query} />
      {query ? (
        <Results key={query} query={query} />
      ) : (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-soft">
          Try
          {examples.map((example) => (
            <Link key={example} href={`/search?q=${encodeURIComponent(example)}`} className="rounded-lg bg-sheet px-3 py-1.5 font-semibold text-ink hover:bg-marker hover:text-chip">{example}</Link>
          ))}
        </p>
      )}
    </>
  );
}

function Results({ query }: { query: string }) {
  const key = `q:${query}`;
  const results = usePrices([key])[key];
  const [kind, setKind] = useState<Kind | "all">(expectedKind(query) ?? "all");
  const [inStock, setInStock] = useState(false);
  const [descending, setDescending] = useState(false);

  const found = (results ?? []).flatMap(({ listings }) => listings);
  const counts = Map.groupBy(found, (listing) => listing.kind);
  // The guess can be wrong. Then everything is better than an empty page
  const shownKind = kind !== "all" && counts.has(kind) ? kind : "all";
  const listings = found
    .filter((listing) => (shownKind === "all" || listing.kind === shownKind) && (!inStock || listing.inStock))
    .sort((a, b) => (descending ? b.price - a.price : a.price - b.price));
  const best = listings
    .filter((listing) => listing.inStock && !listing.note && !looksWrong(listing, listings))
    .reduce<(typeof listings)[number] | undefined>((low, listing) => (low && low.price <= listing.price ? low : listing), undefined);
  const waiting = !isDone(results);

  const chip = "rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums bg-sheet hover:bg-line aria-pressed:bg-ink aria-pressed:text-sheet";
  const Direction = descending ? ArrowDownWideNarrow : ArrowUpNarrowWide;

  return (
    <div className="mt-5">
      <ShopStatus prices={key} words={query} results={results} />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {counts.size > 1 && (
          <>
            <button aria-pressed={shownKind === "all"} onClick={() => setKind("all")} className={chip}>All {found.length}</button>
            {[...counts].sort((a, b) => b[1].length - a[1].length).map(([name, group]) => (
              <button key={name} aria-pressed={shownKind === name} onClick={() => setKind(name)} className={chip}>{kindNames[name]} {group.length}</button>
            ))}
          </>
        )}
        {found.length > 0 && (
          <span className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <label className="flex cursor-pointer items-center gap-2 px-1 py-1.5 text-sm font-semibold">
              <input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} className="size-4 accent-ink" /> In stock only
            </label>
            <button onClick={() => setDescending(!descending)} className={`${chip} flex items-center gap-1.5`}>
              <Direction size={16} aria-hidden /> {descending ? "Highest first" : "Lowest first"}
            </button>
            <button onClick={() => download(toCsv(listings), `${query.replace(/\W+/g, "-")}.csv`, "text/csv")} className={`${chip} flex items-center gap-1.5`}>
              <Table size={16} aria-hidden /> Save for Excel
            </button>
          </span>
        )}
      </div>

      <p aria-live="polite" className="mt-6 text-sm text-soft">
        {best ? <>Best price in stock: <b className="text-ink">{formatPrice(best.price)}</b></> : waiting ? "Asking the shops" : listings.length ? "Nothing of this is marked as in stock" : ""}
      </p>
      <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl bg-sheet empty:hidden">
        {listings.map((listing) => (
          <li key={listing.url} className="flex items-center gap-3 py-3 pr-2 pl-4">
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-medium">{listing.title}</span>
              <Facts listing={listing} />
            </span>
            <Price listing={listing} best={listing === best} />
            <ShopLink listing={listing} />
          </li>
        ))}
        {waiting && [0, 1, 2].map((line) => (
          <li key={line} aria-hidden className="flex animate-pulse justify-between gap-10 p-5"><span className="h-4 w-1/2 rounded bg-line" /><span className="h-4 w-24 rounded bg-line" /></li>
        ))}
      </ul>
      {!waiting && !listings.length && (
        <div className="rounded-xl bg-sheet p-6">
          <p className="text-lg font-bold">Nothing found for “{query}”</p>
          <p className="mt-1 text-soft">Shops mostly match exact words. A shorter name often helps, such as “5070” or “B650M”.</p>
        </div>
      )}
    </div>
  );
}
