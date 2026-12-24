"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import flag from "@/public/sri-lanka-flag.webp";

const links = [
  { href: "/", name: "Build a PC" },
  { href: "/search", name: "Find a part" },
  { href: "/docs", name: "How it works" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="bg-sheet">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 leading-none">
          <Image src={flag} alt="" width={34} height={34} loading="eager" />
          <span className="wide text-[1.0625rem] leading-[1.05] font-extrabold tracking-tight">PC Price<br />Comparator</span>
        </Link>
        <nav aria-label="Main" className="order-last -mx-2 flex w-full sm:order-none sm:mx-0 sm:w-auto">
          {links.map(({ href, name }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="rounded-lg px-2.5 py-1.5 text-[0.9375rem] font-semibold text-soft hover:text-ink aria-[current]:text-ink aria-[current]:underline aria-[current]:decoration-marker aria-[current]:decoration-4 aria-[current]:underline-offset-[6px]"
            >
              {name}
            </Link>
          ))}
        </nav>
        {path !== "/search" && (
          <Form action="/search" role="search" className="ml-auto flex w-36 items-center rounded-lg bg-page focus-within:ring-2 focus-within:ring-ink sm:w-64">
            <Search size={17} className="ml-3 shrink-0 text-soft" aria-hidden />
            <input name="q" type="search" required minLength={2} maxLength={80} aria-label="Find a part" placeholder="RTX 5070" className="w-full bg-transparent px-2.5 py-2 text-base outline-none placeholder:text-soft sm:text-sm" />
          </Form>
        )}
      </div>
    </header>
  );
}
