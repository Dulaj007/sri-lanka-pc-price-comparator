import type { Metadata } from "next";
import Link from "next/link";

import { Article, Section } from "@/components/ui/Text";
import { shops } from "@/lib/shops";

export const metadata: Metadata = {
  title: "About",
  description: "Which shops are compared, how they are treated, and who is behind this site.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <Article title="About" intro="Finding the price of a PC in Sri Lanka usually means seven open tabs and a notebook. This site does that part.">
      <Section title="Shops">
        <ul className="grid gap-2 sm:grid-cols-2 [&_li]:mt-0">
          {shops.map(({ host, name, linkOnly }) => (
            <li key={host}>
              <a href={`https://${host}`} target="_blank" rel="noopener noreferrer" className="group flex items-baseline justify-between gap-3 rounded-xl bg-sheet px-4 py-3 no-underline! hover:bg-marker hover:text-chip">
                {name} <span className="text-sm font-normal text-soft group-hover:text-chip">{linkOnly ? "linked only" : host}</span>
              </a>
            </li>
          ))}
        </ul>
        <p>Chama Computers does not allow automated searches, so the site only links to its own search. TechZone, Game Street and MD Computers do not answer requests from data centres. When that happens, you see a link to their search with the right words. Is your shop missing? Open an issue on <a href="https://github.com/Dulaj007/sri-lanka-pc-price-comparator/issues">GitHub</a>.</p>
      </Section>

      <Section title="How the shops are treated">
        <ul className="list-disc pl-5">
          <li>The rules in the robots.txt of each shop are read and followed, including waiting times.</li>
          <li>Requests say openly where they come from, and a shop gets only one at a time.</li>
          <li>Answers are kept for 30 minutes, so a shop is asked once and not for every visitor.</li>
        </ul>
        <p>Do you run one of these shops and have a wish? An issue on GitHub is enough.</p>
      </Section>

      <Section title="Good to know">
        <p>
          This is an independent project for learning, made by <a href="https://github.com/Dulaj007">Yasitha Dulaj</a>. It has no connection to the shops and earns nothing from the links. Prices can be wrong or out of date, so check them at the shop before you buy.
        </p>
        <p>More details are on <Link href="/docs">how it works</Link>.</p>
      </Section>
    </Article>
  );
}
