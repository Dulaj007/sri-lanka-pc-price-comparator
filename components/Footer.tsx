import Link from "next/link";

const link = "font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-x-10 gap-y-3 px-4 py-6 pb-24 text-sm text-soft sm:px-6 md:pb-6">
        <p className="max-w-2xl">
          Prices come from the shops and can be up to 30 minutes old. Check them at the shop before you buy. This site is independent and earns nothing from the links.
        </p>
        <p className="flex gap-5">
          <Link href="/about" className={link}>About</Link>
          <a href="https://github.com/Dulaj007/sri-lanka-pc-price-comparator" className={link}>Source code</a>
        </p>
      </div>
    </footer>
  );
}
