// Page frame shared by every route: site header with navigation, then the page content.
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { cn } from "~/lib/utils";

/** Renders the header with Shorten and Stats links above the page content. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <nav aria-label="Main" className="mx-auto flex max-w-3xl items-center gap-6 px-4 py-3">
          <span className="font-semibold">URL Shortener</span>
          <NavLink to="/" end className={navLinkClass}>
            Shorten
          </NavLink>
          <NavLink to="/urls" className={navLinkClass}>
            Stats
          </NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
    </div>
  );
}

/** Highlights the link of the current page; NavLink also sets aria-current for screen readers. */
function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn("text-sm text-muted-foreground hover:text-foreground", isActive && "font-medium text-foreground");
}
