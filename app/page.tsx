import type { Metadata } from "next";

import { Builder } from "@/components/build/Builder";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <Builder />;
}
