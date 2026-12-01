"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { TelegramIcon } from "./SocialIcons";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/reactions", label: "Matchday" },
  { href: "/articles", label: "Articles" },
  { href: "/picks", label: "Picks" },
  { href: "/all-access", label: "All Access" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#e5e5ea] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Glitch Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center transition-opacity hover:opacity-80"
          >
            <img
              src="/kombo-logo-ink.png"
              alt="KOMBO"
              className="h-5 w-auto sm:h-6"
            />
          </Link>

          {/* Center: Clean Airy Horizontal Nav with Active Bottom Border */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`) ||
                    (item.href === "/all-access" && pathname.startsWith("/podcast"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative whitespace-nowrap py-5 text-[13px] font-semibold transition-colors ${
                    active
                      ? "text-[#0d0d0f]"
                      : "text-[#6e6e77] hover:text-[#0d0d0f]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#7c3aed]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Kombo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[#0d0d0f] transition-colors hover:border-[#d8d8e0] hover:bg-[#f6f6f8]"
            >
              <Search className="h-4 w-4" />
            </button>

            <a
              href="https://t.me/ultimatekombo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-[#0d0d0f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#7c3aed]"
            >
              <span className="h-2 w-2 rounded-full bg-[#a855f7]" />
              <span>Join Telegram</span>
            </a>
          </div>

          {/* Mobile Top Actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Kombo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] text-[#0d0d0f]"
            >
              <Search className="h-4 w-4 text-[#7c3aed]" />
            </button>
            <a
              href="https://t.me/ultimatekombo"
              target="_blank"
              rel="noreferrer"
              aria-label="Join Telegram"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d0d0f] text-white hover:bg-[#7c3aed]"
            >
              <TelegramIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
