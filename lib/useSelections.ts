import { useMemo, useSyncExternalStore } from "react";

import { repair, Selections } from "./build";
import type { PartKey } from "./parts";
import { readBuild, writeBuild } from "./share";

const CHANGED = "build-changed";

const subscribe = (listener: () => void) => {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("popstate", listener);
  };
};

/** The chosen parts live in the address, so a link or a reload brings the build back. */
export function useSelections() {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const selections = useMemo(() => readBuild(search), [search]);

  const replace = (next: Selections) => {
    const query = writeBuild(repair(next));
    window.history.replaceState(null, "", query ? `/?${query}` : "/");
    window.dispatchEvent(new Event(CHANGED));
  };
  const choose = (key: PartKey, id: string | undefined) => {
    const next = { ...readBuild(window.location.search) };
    if (id) next[key] = id;
    else delete next[key];
    replace(next);
  };
  return { selections, choose, replace };
}
