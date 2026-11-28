"use client";

import { Moon, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { type MouseEvent, useEffect, useSyncExternalStore } from "react";

import { chooseTheme, currentTheme, themeColors, watchTheme } from "@/lib/theme";

/** Switches between light and dark. */
export function ThemeButton() {
  const theme = useSyncExternalStore(watchTheme, currentTheme, () => "light" as const);
  const other = theme === "dark" ? "light" : "dark";
  const path = usePathname();

  // The tags know the theme of the browser, but not the choice of the visitor
  useEffect(() => {
    document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]").forEach((tag) => (tag.content = themeColors[theme]));
  }, [theme, path]);

  function change({ currentTarget }: MouseEvent<HTMLButtonElement>) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) return chooseTheme(other);
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty("--from", `${left + width / 2}px ${top + height / 2}px`);
    document.startViewTransition(() => chooseTheme(other));
  }

  return (
    <button
      type="button"
      onClick={change}
      aria-label="Dark mode"
      aria-pressed={theme === "dark"}
      title={`Switch to the ${other} theme`}
      className="order-1 ml-auto grid size-10 shrink-0 place-items-center rounded-lg bg-page text-soft transition-colors hover:text-ink md:order-none md:-ml-3 noscript:hidden"
    >
      {/* The style sheet picks the icon, so it is right before the script of the page has loaded */}
      <Moon size={18} className="dark:hidden" aria-hidden />
      <Sun size={18} className="hidden dark:block" aria-hidden />
    </button>
  );
}
