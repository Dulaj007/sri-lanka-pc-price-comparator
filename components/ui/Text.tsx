import type { ReactNode } from "react";

/** A page to read. */
export function Article({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="wide text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-lg text-soft">{intro}</p>
      {children}
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 flex flex-col gap-3 leading-relaxed [&_a]:font-semibold [&_a]:underline [&_a]:decoration-marker [&_a]:decoration-3 [&_a]:underline-offset-4 [&_li]:mt-2">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
