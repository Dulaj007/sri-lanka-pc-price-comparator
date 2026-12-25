"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { checkBuild, fittingOptions, listingsFor, PartResults, pick, Picks, Strategy, total } from "@/lib/build";
import { formatPrice } from "@/lib/format";
import { findOption, options, PartKey, partKeys } from "@/lib/parts";
import { presets } from "@/lib/presets";
import { isDone, usePrices } from "@/lib/prices";
import { searchedShops } from "@/lib/shops";
import type { Listing } from "@/lib/types";
import { useSelections } from "@/lib/useSelections";
import { Block } from "./Block";
import { Board } from "./Board";
import { BuildList, strategies } from "./BuildList";
import { Offers } from "./Offers";

export function Builder() {
  const { selections, choose, replace } = useSelections();
  const [open, setOpen] = useState<PartKey>("cpu");
  const [strategy, setStrategy] = useState<Strategy>("cheapest");
  const [own, setOwn] = useState<Partial<Record<PartKey, string>>>({}); // Links of offers picked by hand

  const chosen = partKeys.filter((part) => selections[part]);
  const answers = usePrices(chosen.map((part) => selections[part] as string));
  const results: PartResults = Object.fromEntries(chosen.map((part) => [part, answers[selections[part] as string]]));
  const waiting = (part: PartKey) => Boolean(selections[part]) && !isDone(results[part]);

  const offers = {
    cheapest: pick("cheapest", results, selections),
    warranty: pick("warranty", results, selections),
    "one-shop": pick("one-shop", results, selections),
  };
  const picks: Picks = { ...offers[strategy] };
  let byHand = false;
  for (const part of chosen) {
    const listing = own[part] && listingsFor(part, results, selections).find(({ url }) => url === own[part]);
    if (listing) {
      byHand ||= listing.url !== picks[part]?.url;
      picks[part] = listing;
    }
  }

  const answered = chosen.reduce((sum, part) => sum + (results[part]?.length ?? 0), 0);
  const progress = chosen.length ? answered / (chosen.length * searchedShops.length) : 0;
  const sum = formatPrice(total(picks));
  const state = !chosen.length
    ? "Pick a processor, or start from a ready list"
    : progress < 1
      ? "Asking the shops"
      : `${Object.keys(picks).length} of ${chosen.length} parts found`;

  function choosePart(part: PartKey, id: string | undefined) {
    choose(part, id);
    setOpen(part);
  }
  function loadPreset(preset: (typeof presets)[number]) {
    replace(preset.selections);
    setOwn({});
    setOpen("cpu");
  }
  function chooseStrategy(next: Strategy) {
    setStrategy(next);
    setOwn({});
  }
  function show(part: PartKey) {
    setOpen(part);
    document.getElementById("board")?.scrollIntoView({ behavior: "smooth" });
  }

  const offersOf = (part: PartKey) => (
    <Offers
      part={part}
      options={fittingOptions(part, options[part], selections)}
      option={findOption(part, selections[part])}
      listings={listingsFor(part, results, selections)}
      results={results[part]}
      waiting={waiting(part)}
      picked={picks[part]}
      best={offers.cheapest[part]}
      onChoose={(id) => choosePart(part, id)}
      onPick={(listing: Listing) => setOwn({ ...own, [part]: listing.url })}
    />
  );

  return (
    <>
      <div className="flex flex-col justify-between gap-x-10 gap-y-4 pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="wide text-[clamp(1.9rem,1.2rem+2.6vw,3.25rem)] leading-[1.02] font-extrabold tracking-tight text-balance">
            Build a PC at today&apos;s prices
          </h1>
          <p className="mt-2 max-w-xl text-soft">
            Plug in the parts you want. Sri Lankan shops are asked right away, and only parts that fit together are offered.
          </p>
        </div>
        <div className="lg:max-w-[25rem] xl:w-[400px] xl:shrink-0">
          <p className="mb-1.5 text-[0.8125rem] font-semibold text-soft">Start from a ready list</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button key={preset.name} title={preset.detail} onClick={() => loadPreset(preset)} className="rounded-lg bg-sheet px-3.5 py-2 text-sm font-semibold hover:bg-marker hover:text-chip">
                {preset.name}
              </button>
            ))}
            {chosen.length > 0 && (
              <button onClick={() => { replace({}); setOwn({}); setOpen("cpu"); }} className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-soft hover:text-danger">
                <RotateCcw size={15} aria-hidden /> Empty the board
              </button>
            )}
          </div>
        </div>
      </div>

      <div id="board" className="grid scroll-mt-4 gap-4 xl:grid-cols-[1fr_400px]">
        <Board
          plugged={(part) => Boolean(selections[part])}
          waiting={waiting}
          onUnplug={(part) => choose(part, undefined)}
          renderBlock={(part, onGrab) => (
            <>
              <Block
                part={part}
                options={fittingOptions(part, options[part], selections)}
                option={findOption(part, selections[part])}
                listing={picks[part]}
                offers={listingsFor(part, results, selections).length}
                waiting={waiting(part)}
                active={open === part}
                onOpen={() => setOpen(part)}
                onChoose={(id) => choosePart(part, id)}
                onGrab={onGrab}
              />
              {/* On phones the offers open right below their part */}
              {open === part && <div className="mt-2 flex max-h-[70vh] flex-col overflow-y-auto rounded-xl bg-sheet md:hidden">{offersOf(part)}</div>}
            </>
          )}
          hub={
            <div className="chip flex h-full flex-col justify-between rounded-md px-5 py-4 text-print">
              <p className="narrow flex justify-between text-sm font-semibold text-chip-soft">
                <span>Total</span>
                <span>{byHand ? "Your own choice" : strategies[strategy].name}</span>
              </p>
              <p className="wide text-[clamp(1.5rem,3.1vw,2.6rem)] leading-none font-extrabold whitespace-nowrap text-white tabular-nums xl:text-[clamp(1.5rem,2.3vw,2.6rem)]">{sum}</p>
              <div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full origin-left rounded-full bg-marker transition-transform duration-500" style={{ transform: `scaleX(${progress})` }} />
                </div>
                <p className="narrow mt-2 flex justify-between gap-2 text-[0.8125rem] text-chip-soft">
                  <span>{state}</span>
                  {chosen.length > 0 && <a href="#list" className="font-semibold text-marker underline">See the list</a>}
                </p>
              </div>
            </div>
          }
        />
        <div className="relative hidden md:block">
          <div className="flex flex-col overflow-hidden rounded-2xl bg-sheet max-xl:max-h-[620px] xl:absolute xl:inset-0 [&:has(h3)]:overflow-y-auto">{offersOf(open)}</div>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{progress === 1 ? `Total ${sum}` : ""}</p>

      {chosen.length > 0 && (
        <>
          <BuildList
            selections={selections}
            picks={picks}
            offers={offers}
            strategy={byHand ? null : strategy}
            hints={checkBuild(selections, picks)}
            onStrategy={chooseStrategy}
            onOpen={show}
          />
          <a href="#list" className="fixed inset-x-3 bottom-3 z-20 flex items-center justify-between rounded-xl bg-chip px-4 py-3 text-white shadow-xl ring-1 ring-white/15 md:hidden">
            <span className="text-sm text-chip-soft">{state}</span>
            <span className="text-lg font-extrabold text-marker tabular-nums">{sum}</span>
          </a>
        </>
      )}
    </>
  );
}
