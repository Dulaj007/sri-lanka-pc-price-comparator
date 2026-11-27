import { useId } from "react";

import { ShopStatus } from "@/components/ui/ShopStatus";
import { Facts, Price, ShopLink } from "@/components/ui/Offer";
import { looksWrong } from "@/lib/build";
import { Option, PartKey, partNames } from "@/lib/parts";
import type { Listing, ShopResult } from "@/lib/types";

interface Props {
  part: PartKey;
  options: Option[];
  option?: Option;
  listings: Listing[];
  results?: ShopResult[];
  waiting: boolean;
  picked?: Listing;
  best?: Listing;
  onChoose: (id: string) => void;
  onPick: (listing: Listing) => void;
}

/** The price list of the part that is open: first the choices, then every offer for the chosen one. */
export function Offers({ part, options, option, listings, results, waiting, picked, best, onChoose, onPick }: Props) {
  const name = useId();
  const groups = [...new Set(options.map(({ group }) => group))];

  if (!option) {
    return (
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div>
          <h2 className="text-xl font-bold">{partNames[part]}</h2>
          <p className="text-sm text-soft">{hints[part]}</p>
        </div>
        {groups.map((group) => (
          <div key={group}>
            {groups.length > 1 && <h3 className="mb-1.5 text-[0.8125rem] font-semibold text-soft">{group}</h3>}
            <div className="flex flex-wrap gap-1.5">
              {options.filter((entry) => entry.group === group).map(({ id, label }) => (
                <button key={id} onClick={() => onChoose(id)} className="rounded-lg border border-line bg-tint px-3 py-2 text-left text-sm font-medium hover:border-ink hover:bg-marker hover:text-chip">
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl leading-tight font-bold">{option.label}</h2>
          <span className="shrink-0 text-sm text-soft tabular-nums">{listings.length} {listings.length === 1 ? "offer" : "offers"}</span>
        </div>
        <ShopStatus prices={option.id} words={option.query} results={results} />
      </div>

      {listings.length === 0 && !waiting && (
        <p className="p-5 text-sm text-soft">No shop lists this part new at the moment. Choose a similar one, or look at the shops above that can only be searched by hand.</p>
      )}
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
        {listings.map((listing) => (
          <li key={listing.url} className="flex items-center gap-1 pr-2 has-checked:bg-tint has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ink">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-4 sm:pl-5">
              <input
                type="radio"
                name={name}
                checked={listing.url === picked?.url}
                onChange={() => onPick(listing)}
                className="size-4 shrink-0 accent-ink outline-none"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-snug">{listing.title}</span>
                <Facts listing={listing} />
                {looksWrong(listing, listings) && <span className="text-[0.8125rem] font-medium text-danger">Much cheaper than all others, probably a typing mistake</span>}
              </span>
              <Price listing={listing} best={listing.url === best?.url} />
            </label>
            <ShopLink listing={listing} />
          </li>
        ))}
        {waiting && [0, 1, 2].map((line) => (
          <li key={line} aria-hidden className="flex animate-pulse items-center gap-3 px-5 py-4">
            <span className="size-4 rounded-full bg-line" />
            <span className="h-3.5 flex-1 rounded bg-line" />
            <span className="h-3.5 w-20 rounded bg-line" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const hints: Record<PartKey, string> = {
  cpu: "Start here. Boards and memory that do not fit your processor are hidden afterwards.",
  cooler: "Boxed processors mostly include a simple cooler. Tray processors and fast ones need their own.",
  motherboard: "Only boards for the socket of your processor are shown.",
  ram: "Only the memory type that works with your processor is shown.",
  gpu: "Needed for games and 3D. An office PC works without one, if the processor has graphics.",
  storage: "Windows and programs go here. NVMe is the fastest.",
  storage2: "Optional, for example a cheap hard disk for photos and films.",
  psu: "Choose the graphics card first, then we can tell if the power is enough.",
  case: "Any size works with most boards. A small case needs a small board.",
};
