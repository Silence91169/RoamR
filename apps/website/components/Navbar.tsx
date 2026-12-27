"use client";

import Image from "next/image";
import { useState } from "react";

const links = [
  { href: "#modes", label: "Solo and group" },
  { href: "#safety", label: "Safety" },
  { href: "#planning", label: "Trip planning" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className="absolute inset-x-0 top-0 z-50"
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-4 md:px-10 md:py-6">
        <a href="#main" className="flex min-h-11 items-center gap-2.5">
          <Image src="/assets/logo.webp" alt="" width={31} height={36} className="h-9 w-auto" />
          <span className="text-2xl font-extrabold tracking-tight">Roamr</span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 font-semibold md:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="py-2 underline-offset-8 hover:underline">
              {link.label}
            </a>
          ))}
          <a
            href="#waitlist"
            className="rounded-full bg-night px-6 py-3 text-white transition-colors hover:bg-surface"
          >
            Get early access
          </a>
        </nav>

        <button
          type="button"
          className="-mr-2 grid size-11 place-items-center md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={open ? "M6 18 18 6M6 6l12 12" : "M4 8h16M4 16h16"} />
          </svg>
        </button>
      </div>

      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="mx-4 rounded-2xl border border-night/10 bg-white p-3 text-lg font-semibold md:hidden"
        >
          {[...links, { href: "#waitlist", label: "Get early access" }].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-3 active:bg-mist"
            >
              {link.label}
            </a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
