import { isAllowed, parseRobots, RobotsRules } from "./robots";

/** Tells the shops who is asking. */
const USER_AGENT =
  "sri-lanka-pc-price-comparator/2.0 (+https://github.com/Dulaj007/sri-lanka-pc-price-comparator; price comparison, not commercial)";

const TIMEOUT = 12_000;
const SPACING = 1_000; // Milliseconds between two requests to the same shop, unless it asks for more
const ROBOTS_AGE = 6 * 60 * 60 * 1000;

/** An error with a text that visitors can read. */
export class ShopError extends Error {
  constructor(message: string, readonly refused = false) {
    super(message);
  }
}

const nextFree = new Map<string, number>();
const robots = new Map<string, { at: number; rules: Promise<RobotsRules> }>();

/** Requests to one shop wait in line, also when they start at the same moment. */
async function waitForTurn(host: string, spacing: number) {
  const now = Date.now();
  const start = Math.max(now, nextFree.get(host) ?? 0);
  nextFree.set(host, start + spacing);
  if (start > now) await new Promise((resolve) => setTimeout(resolve, start - now));
}

function getRobots(origin: string): Promise<RobotsRules> {
  const known = robots.get(origin);
  if (known && Date.now() - known.at < ROBOTS_AGE) return known.rules;

  const rules = fetch(`${origin}/robots.txt`, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT) }).then(
    async (response) => parseRobots(response.ok ? await response.text() : ""),
  );
  robots.set(origin, { at: Date.now(), rules });
  rules.catch(() => robots.delete(origin)); // Try again next time
  return rules;
}

/** Loads a page of a shop as text, if its robots.txt allows that. */
export async function fetchText(url: string, init?: RequestInit): Promise<string> {
  const { origin, host } = new URL(url);
  try {
    const rules = await getRobots(origin);
    if (!isAllowed(rules, url)) throw new ShopError("Does not allow automated searches", true);

    await waitForTurn(host, Math.max(SPACING, rules.crawlDelay * 1000));
    const response = await fetch(url, {
      ...init,
      headers: { "User-Agent": USER_AGENT, ...init?.headers },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    // Several shops block all data centres. That is their choice, so the site links to them instead
    if (response.status === 401 || response.status === 403) throw new ShopError("Does not answer this server", true);
    if (!response.ok) throw new ShopError(`Answered with error ${response.status}`);
    return await response.text();
  } catch (error) {
    if (error instanceof ShopError) throw error;
    throw new ShopError((error as Error).name === "TimeoutError" ? "Took too long to answer" : "Could not be reached");
  }
}
