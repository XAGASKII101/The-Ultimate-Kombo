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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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

          {/* Segmented Nav (Desktop) */}
          <nav className="hidden items-center rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1 lg:flex">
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
                  className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                    active
                      ? "bg-white text-[#7c3aed] shadow-2xs ring-1 ring-[#e5e5ea]"
                      : "text-[#6e6e77] hover:text-[#0d0d0f]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Kombo"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] px-3.5 text-xs font-medium text-[#6e6e77] transition-colors hover:border-[#7c3aed]/40 hover:bg-white hover:text-[#0d0d0f]"
            >
              <Search className="h-3.5 w-3.5 text-[#7c3aed]" />
              <span className="hidden xl:inline">Search</span>
            </button>

            <a
              href="https://t.me/ultimatekombo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0d0d0f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#7c3aed]"
            >
              <TelegramIcon className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </a>
          </div>

          {/* Mobile Top Actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Kombo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] text-[#0d0d0f]"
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
