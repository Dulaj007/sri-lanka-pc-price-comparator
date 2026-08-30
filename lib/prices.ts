import { useEffect, useSyncExternalStore } from "react";

import { findById, relevant } from "./parts";
import { searchedShops, Shop } from "./shops";
import { searchStore } from "./storeApi";
import type { ShopResult } from "./types";

/**
 * Answers of the shops, kept outside of React so they survive a change of page.
 * A key is the id of a part, or "q:" and a free text.
 */
type Answers = Record<string, ShopResult[]>;

let answers: Answers = {};
const none: Answers = {};
const order = searchedShops.map(({ host }) => host);
const listeners = new Set<() => void>();
const asked = new Set<string>();
const wanted = new Set<string>();
const queues = new Map<string, Promise<void>>();

/** Works without our server, which some shops do not answer. */
async function askStore({ host, openStore }: Shop, key: string): Promise<ShopResult> {
  const query = key.startsWith("q:") ? key.slice(2) : (findById(key)?.query ?? "");
  const listings = await searchStore(host, openStore!, query, async (url) => {
    const response = await fetch(url, { credentials: "omit", signal: AbortSignal.timeout(12_000) });
    if (!response.ok) throw new Error(`${response.status}`);
    return response.json();
  });
  return { shop: host, ok: true, listings: relevant(key, listings), checkedAt: new Date().toISOString() };
}

async function askServer(shop: string, key: string): Promise<ShopResult> {
  const query: Record<string, string> = key.startsWith("q:") ? { q: key.slice(2) } : { part: key };
  try {
    const response = await fetch(`/api/search?${new URLSearchParams({ ...query, shop })}`);
    if (response.ok) return (await response.json()) as ShopResult;
  } catch {
    // Handled below, like an answer with an error
  }
  return { shop, ok: false, listings: [], checkedAt: "", error: "Could not be reached" };
}

/** Every shop gets one question at a time, but the shops do not wait for each other. */
function ask(key: string) {
  for (const shop of searchedShops) {
    const { host } = shop;
    const id = `${host} ${key}`;
    if (asked.has(id)) continue;
    asked.add(id);
    const turn = (queues.get(host) ?? Promise.resolve()).then(async () => {
      if (!wanted.has(key)) {
        asked.delete(id); // Changed in the meantime
        return;
      }
      const result = shop.openStore
        ? await askStore(shop, key).catch(() => askServer(host, key))
        : await askServer(host, key);
      if (!result.ok && !result.refused) asked.delete(id); // May be tried again later
      const known = [...(answers[key] ?? []).filter(({ shop }) => shop !== host), result];
      // Always the same order, so equal prices do not lead to another pick each time
      answers = { ...answers, [key]: known.sort((a, b) => order.indexOf(a.shop) - order.indexOf(b.shop)) };
      listeners.forEach((listener) => listener());
    });
    queues.set(host, turn);
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Asks for everything in `keys` and returns what is known so far. */
export function usePrices(keys: string[]): Answers {
  const all = keys.join("\n");
  useEffect(() => {
    const list = all ? all.split("\n") : [];
    list.forEach((key) => {
      wanted.add(key);
      ask(key);
    });
    return () => list.forEach((key) => wanted.delete(key));
  }, [all]);
  return useSyncExternalStore(subscribe, () => answers, () => none);
}

export const isDone = (results: ShopResult[] | undefined) => results?.length === searchedShops.length;

/** Asks the shops again that could not answer. */
export function retry(key: string) {
  answers = { ...answers, [key]: (answers[key] ?? []).filter(({ ok, refused }) => ok || refused) };
  listeners.forEach((listener) => listener());
  ask(key);
}
