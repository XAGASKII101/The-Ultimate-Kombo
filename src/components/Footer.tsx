import Link from "next/link";
import { Lock } from "lucide-react";
import { InstagramIcon, TelegramIcon, TikTokIcon, YouTubeIcon } from "./SocialIcons";

const FOOTER_SOCIALS = [
  {
    name: "Telegram",
    href: "https://t.me/ultimatekombo",
    icon: TelegramIcon,
    className: "bg-[#7c3aed] text-white hover:bg-[#6d28d9]",
  },
  {
    name: "YouTube",
    href: "https://youtube.com/",
    icon: YouTubeIcon,
    className: "bg-white/10 text-white hover:bg-white hover:text-[#0d0d0f]",
  },
  {
    name: "Instagram",
    href: "https://instagram.com/",
    icon: InstagramIcon,
    className: "bg-white/10 text-white hover:bg-white hover:text-[#0d0d0f]",
  },
  {
    name: "TikTok",
    href: "https://tiktok.com/",
    icon: TikTokIcon,
    className: "bg-white/10 text-white hover:bg-white hover:text-[#0d0d0f]",
  },
];

export function Footer() {
  return (
    <footer className="mt-16 bg-[#0d0d0f] pb-24 text-zinc-400 lg:mt-20 lg:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-block">
              <img
                src="/kombo-logo.png"
                alt="KOMBO"
                className="h-6 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              Official digital hub of <strong className="text-white">Obi Kevin Nduka</strong>{" "}
              (widely known as <strong className="text-white">Ultimate Kombo</strong> /{" "}
              <span className="text-zinc-200">Obi Nduka Kelvin</span>) — post-match football
              reactions, polished editorial breakdowns, VIP stadium access, and daily picks.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {FOOTER_SOCIALS.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${social.className}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {social.name}
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Sections
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
              <li>
                <Link href="/reactions" className="hover:text-white">
                  Matchday Reactions
                </Link>
              </li>
              <li>
                <Link href="/articles" className="hover:text-white">
                  Articles
                </Link>
              </li>
              <li>
                <Link href="/picks" className="hover:text-white">
                  Picks &amp; Community
                </Link>
              </li>
              <li>
                <Link href="/all-access" className="hover:text-white">
                  All Access &amp; Podcast
                </Link>
              </li>
              <li>
                <Link href="/all-access?tab=podcast" className="hover:text-white">
                  The Podcast
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Partnerships &amp; Desk
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
              <li>
                <Link href="/about" className="hover:text-white">
                  About Obi Kevin Nduka
                </Link>
              </li>
              <li>
                <Link href="/about#booking" className="hover:text-white">
                  Brand Bookings
                </Link>
              </li>
              <li className="pt-2">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-[#c4b5fd]"
                >
                  <Lock className="h-3 w-3" />
                  Media Team Studio (/admin)
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© 2026 Ultimate Kombo (Obi Kevin Nduka). All rights reserved.</p>
          <p>Matchday Reactions, Editorial Desk &amp; VIP Football Access.</p>
        </div>
      </div>
    </footer>
  );
}
