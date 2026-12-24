import type { Metadata } from "next";
import Link from "next/link";

import { Article, Section } from "@/components/ui/Text";

export const metadata: Metadata = {
  title: "How it works",
  description: "How to build a PC, compare offers and share the list, and where the prices come from.",
  alternates: { canonical: "/docs" },
};

export default function Docs() {
  return (
    <Article title="How it works" intro="From an empty board to a shopping list in about a minute.">
      <Section title="Build a PC">
        <ol className="list-decimal pl-5">
          <li><b>Pick a processor</b>, or start from a ready list and change what you like. Boards and memory that do not fit are hidden.</li>
          <li><b>Plug in the other parts.</b> The shops are asked as soon as you choose something. Prices appear on the part while the slower shops are still looking.</li>
          <li><b>Open a part</b> to see all its offers. The best price in stock is marked in yellow. Select another offer if you prefer a brand, a shop or a longer warranty.</li>
          <li><b>Read your list</b> below the board. Switch between the cheapest offers, the longest warranty, or everything from one shop to save on delivery.</li>
          <li><b>Share it.</b> The link contains your parts, so whoever opens it sees the same build with the prices of that day.</li>
        </ol>
        <p>Parts can be dragged around on the board. To remove one, press the plug on it or the trace that leads to it.</p>
      </Section>

      <Section title="What is checked for you">
        <ul className="list-disc pl-5">
          <li>Processor and motherboard have the same socket, and the memory is the type that the board takes.</li>
          <li>The power supply is strong enough for the graphics card.</li>
          <li>A processor that is sold without a cooler gets a reminder, and so does one without graphics.</li>
          <li>Used parts, laptops and complete PCs are left out. Offers that are only sold with a complete PC are marked.</li>
          <li>A price far below all others is marked as a possible typing mistake and never chosen for you.</li>
        </ul>
        <p>Not checked: if a large graphics card or cooler fits into the case, and if an older board needs an update for a newer processor. Ask the shop about both.</p>
      </Section>

      <Section title="Find a part">
        <p>
          <Link href="/search">Search for a name</Link>, such as “RTX 5070” or “B650M”. You can narrow the offers down to one kind of product or to what is in stock, and save the result for Excel.
        </p>
      </Section>

      <Section title="How old the prices are">
        <p>
          Answers are kept for up to 30 minutes, so the shops are not asked the same thing again and again. The price at the shop always counts. Delivery is not included.
        </p>
      </Section>
    </Article>
  );
}
