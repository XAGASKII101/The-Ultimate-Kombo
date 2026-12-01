"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Camera,
  Flame,
  Grid2x2,
  Headphones,
  Home,
  Tv,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { KOMBO_SOCIALS } from "./SocialIcons";

const PRIMARY_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/reactions", label: "Matchday", icon: Tv },
  { href: "/articles", label: "Articles", icon: BookOpen },
  { href: "/picks", label: "Picks", icon: Flame },
];

const MORE_LINKS = [
  {
    href: "/all-access",
    label: "All Access & Podcast",
    desc: "Stadium nights, players, celebrities & podcast",
    icon: Camera,
  },
  {
    href: "/all-access?tab=podcast",
    label: "The Podcast",
    desc: "Long-form football banter & guest shows",
    icon: Headphones,
  },
  {
    href: "/about",
    label: "About Kombo",
    desc: "Bio of Obi Kevin Nduka & brand bookings",
    icon: User,
  },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreActive =
    pathname.startsWith("/all-access") ||
    pathname.startsWith("/podcast") ||
    pathname.startsWith("/about");

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-xl border-t border-[#e5e5ea] bg-white p-5 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-sm bg-[#e5e5ea]" />
            <div className="mb-4 flex items-center justify-between">
              <img
                src="/kombo-logo-ink.png"
                alt="KOMBO"
                className="h-5 w-auto"
              />
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-2 text-[#0d0d0f]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {MORE_LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href.split("?")[0]);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3.5 rounded-lg border p-3.5 transition-colors ${
                      active
                        ? "border-[#0d0d0f] bg-[#0d0d0f] text-white"
                        : "border-[#e5e5ea] bg-[#f6f6f8] text-[#0d0d0f]"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#e5e5ea] bg-white ${
                        active ? "text-[#7c3aed]" : "text-[#0d0d0f]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p
                        className={`text-xs ${
                          active ? "text-zinc-300" : "text-[#6e6e77]"
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-5 border-t border-[#e5e5ea] pt-4">
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
                Channels
              </p>
              <div className="grid grid-cols-2 gap-2">
                {KOMBO_SOCIALS.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 rounded-lg border border-[#e5e5ea] bg-[#f6f6f8] px-3.5 py-2.5 text-xs font-semibold text-[#0d0d0f]"
                    >
                      <Icon className={`h-4 w-4 ${social.iconColor}`} />
                      <span>{social.name}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Squarish Dark Dock */}
      <div className="pointer-events-none fixed bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-0 right-0 z-40 flex justify-center px-3 lg:hidden">
        <nav
          aria-label="Mobile bottom navigation"
          className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#0d0d0f] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.24)] ring-1 ring-white/15"
        >
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.href === "/"
                ? pathname === "/"
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-white text-[#0d0d0f] shadow-xs"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-[#7c3aed]" : ""}`}
                />
                {active && <span className="whitespace-nowrap">{tab.label}</span>}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="More sections"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
              moreOpen || isMoreActive
                ? "bg-white text-[#0d0d0f] shadow-xs"
                : "text-white/75 hover:text-white"
            }`}
          >
            <Grid2x2
              className={`h-4 w-4 shrink-0 ${
                moreOpen || isMoreActive ? "text-[#7c3aed]" : ""
              }`}
            />
            {(moreOpen || isMoreActive) && <span>More</span>}
          </button>
        </nav>
      </div>
    </>
  );
}
