import { describe, expect, it } from "vitest";

import { isAllowed, parseRobots } from "@/lib/robots";

describe("robots.txt", () => {
  it("reads rules about the query, like the ones of pcbuilders.lk", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /*?*post_type=product\nDisallow: /?s=\nAllow: /wp-json/pcbuilders/");
    expect(isAllowed(rules, "https://pcbuilders.lk/?s=rtx&post_type=product")).toBe(false);
    expect(isAllowed(rules, "https://pcbuilders.lk/wp-json/wc/store/v1/products?search=rtx")).toBe(true);
  });

  it("uses the longest rule, and the end sign", () => {
    const rules = parseRobots("User-agent: *\nDisallow: /shop\nAllow: /shop/public\nDisallow: /*.pdf$");
    expect(isAllowed(rules, "https://a.lk/shop/1")).toBe(false);
    expect(isAllowed(rules, "https://a.lk/shop/public/1")).toBe(true);
    expect(isAllowed(rules, "https://a.lk/list.pdf")).toBe(false);
    expect(isAllowed(rules, "https://a.lk/list.pdf?x=1")).toBe(true);
  });

  it("ignores groups for other programs, and reads names that share a group", () => {
    const rules = parseRobots("User-agent: AhrefsBot\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent:*\nDisallow: /cart\nCrawl-delay:3");
    expect(isAllowed(rules, "https://a.lk/search")).toBe(true);
    expect(isAllowed(rules, "https://a.lk/cart")).toBe(false);
    expect(rules.crawlDelay).toBe(3);
  });

  it("allows everything without rules", () => {
    expect(isAllowed(parseRobots(""), "https://a.lk/?s=x")).toBe(true);
  });
});
