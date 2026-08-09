import type { Metadata } from "next";

import { QuickSearch } from "@/components/QuickSearch";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const query = readQuery((await searchParams).q);
  return {
    title: query ? `Prices for ${query}` : "Find a part",
    description: "Look for one PC part and see every offer from Sri Lankan online shops, sorted by price.",
    // Every search is its own address, so results stay out of search engines
    robots: { index: !query, follow: true },
  };
}

const readQuery = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : (value ?? "")).replace(/\s+/g, " ").trim().slice(0, 80);

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const query = readQuery((await searchParams).q);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="wide mb-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Find a part</h1>
      <QuickSearch query={query.length >= 2 ? query : ""} />
    </div>
  );
}
