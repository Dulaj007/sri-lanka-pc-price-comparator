/** Rules of a robots.txt that apply to this project. */
export interface RobotsRules {
  rules: { path: string; allow: boolean }[];
  crawlDelay: number; // Seconds, 0 if the shop does not name one
}

const NAME = "sri-lanka-pc-price-comparator";

/** Reads the group for this project, or the group for everybody ("*"). */
export function parseRobots(text: string): RobotsRules {
  const groups: { agents: string[]; result: RobotsRules }[] = [];
  let readingAgents = false;

  for (const raw of text.split(/\r?\n/)) {
    const match = raw.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!match) continue;
    const [, key, value] = [match[0], match[1].toLowerCase(), match[2]];

    if (key === "user-agent") {
      // Several names in a row share one group
      if (!readingAgents) groups.push({ agents: [], result: { rules: [], crawlDelay: 0 } });
      groups[groups.length - 1].agents.push(value.toLowerCase());
      readingAgents = true;
      continue;
    }
    readingAgents = false;
    const group = groups[groups.length - 1]?.result;
    if (!group) continue;
    if ((key === "allow" || key === "disallow") && value) group.rules.push({ path: value, allow: key === "allow" });
    if (key === "crawl-delay") group.crawlDelay = Number.parseFloat(value) || 0;
  }

  const own = groups.filter(({ agents }) => agents.some((agent) => agent !== "*" && NAME.includes(agent)));
  const found = own.length ? own : groups.filter(({ agents }) => agents.includes("*"));
  return {
    rules: found.flatMap(({ result }) => result.rules),
    crawlDelay: Math.max(0, ...found.map(({ result }) => result.crawlDelay)),
  };
}

/** Supports "*" and "$", like the official standard (RFC 9309). */
function matches(rule: string, path: string): boolean {
  const pattern = rule
    .replace(/[.+?^{}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\$(?!$)/g, "\\$");
  return new RegExp(`^${pattern}`).test(path);
}

/** The longest matching rule decides. The path includes the query, because shops use it to block searches. */
export function isAllowed({ rules }: RobotsRules, url: string): boolean {
  const { pathname, search } = new URL(url);
  const best = rules
    .filter(({ path }) => matches(path, pathname + search))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return best?.allow ?? true;
}
