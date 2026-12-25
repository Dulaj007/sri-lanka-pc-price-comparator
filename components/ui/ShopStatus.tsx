import { ArrowUpRight, Check, LoaderCircle, RotateCw, X } from "lucide-react";

import { retry } from "@/lib/prices";
import { searchedShops, shops } from "@/lib/shops";
import type { ShopResult } from "@/lib/types";

interface Props {
  /** What was asked, see lib/prices.ts */
  prices: string;
  /** Words for the shops that can only be linked */
  words: string;
  results?: ShopResult[];
}

/** Which shops have answered, with how many offers, and which one has to be checked by hand. */
export function ShopStatus({ prices, words, results = [] }: Props) {
  const failed = results.some(({ ok, refused }) => !ok && !refused);
  const refusing = results.filter(({ refused }) => refused).map(({ shop }) => shop);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {searchedShops.filter(({ host }) => !refusing.includes(host)).map(({ host, name }) => {
        const result = results.find(({ shop }) => shop === host);
        return (
          <span
            key={host}
            title={result?.error}
            className={`flex items-center gap-1 rounded-full border border-line px-2 py-1 ${result?.ok && result.listings.length ? "text-ink" : "text-soft"}`}
          >
            {!result && <LoaderCircle size={12} className="animate-spin" aria-label="Asking" />}
            {result?.ok && <Check size={12} className="text-stock" aria-hidden />}
            {result && !result.ok && <X size={12} className="text-danger" aria-hidden />}
            {name}
            {result && <span className="tabular-nums text-soft">{result.ok ? result.listings.length : "no answer"}</span>}
          </span>
        );
      })}
      {shops.filter(({ host, linkOnly }) => linkOnly || refusing.includes(host)).map(({ host, name, searchUrl, linkOnly }) => (
        <a
          key={host}
          href={searchUrl(words)}
          target="_blank"
          rel="noopener noreferrer"
          title={linkOnly ? "This shop does not allow automated searches" : "This shop does not answer our server"}
          className="flex items-center gap-1 rounded-full border border-dashed border-soft/60 px-2 py-1 text-soft hover:border-ink hover:text-ink"
        >
          Look at {name} <ArrowUpRight size={12} aria-hidden />
        </a>
      ))}
      {failed && (
        <button onClick={() => retry(prices)} className="flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 font-semibold text-sheet">
          <RotateCw size={12} aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}
