import type { Metadata } from "next";
import { Award, Globe2, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { KOMBO_SOCIALS } from "@/components/SocialIcons";

export const metadata: Metadata = {
  title: "About Kombo | Obi Kevin Nduka (Ultimate Kombo / Obi Nduka Kelvin)",
  description:
    "Biography, media reach, and brand partnerships of Obi Kevin Nduka, famously known as Ultimate Kombo (Obi Nduka Kelvin) — global football creator partnered with Ligue 1 and 1xBet.",
};

const SOCIAL_STATS = [
  { label: "Cross-Platform Reach", value: "2.8M+", sub: "Monthly Impressions" },
  { label: "YouTube & Shorts", value: "680K+", sub: "Reactions & Podcast" },
  { label: "TikTok & Reels", value: "1.6M+", sub: "Viral Matchday Clips" },
  { label: "Telegram Community", value: "145K+", sub: "Active Members" },
];

const PARTNERS = [
  {
    name: "Ligue 1",
    role: "Official Creator & Stadium Hospitality Collaborations",
    detail:
      "Pitchside matchday coverage, Paris studio appearances, and creator box takeovers bridging African & European football audiences.",
  },
  {
    name: "1xBet",
    role: "Global Brand Ambassador & Matchday Slips Partner",
    detail:
      "High-converting matchday campaigns, tournament activations across AFCON and Champions League nights, and community giveaways.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* Dual-Tone Bio Header */}
      <section className="grid items-center gap-8 rounded-xl border border-[#d8d8e0] bg-white p-6 sm:p-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
            Biography &amp; Brand Story
          </p>
          <h1 className="font-display text-3xl font-bold leading-[1.12] text-[#0d0d0f] sm:text-4xl">
            Obi Kevin Nduka — Known Worldwide as Ultimate Kombo
          </h1>
          <p className="text-sm leading-relaxed text-[#44444c] sm:text-base">
            Born with an unstoppable love for the beautiful game,{" "}
            <strong className="text-[#0d0d0f]">Obi Kevin Nduka</strong> (also searched online as{" "}
            <strong className="text-[#0d0d0f]">Obi Nduka Kelvin</strong> and{" "}
            <strong className="text-[#0d0d0f]">Ultimate Kombo</strong>) turned raw, unfiltered
            post-match living-room reactions into one of football&apos;s most recognizable creator
            voices.
          </p>
          <p className="text-sm leading-relaxed text-[#6e6e77]">
            Whether Barcelona are fighting back in the 90th minute, Lionel Messi is painting magic
            for Argentina, or Nigeria&apos;s Super Eagles are lighting up AFCON, Kombo captures the
            exact emotion millions of supporters feel—without corporate stiffness.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {KOMBO_SOCIALS.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {social.name}
                </a>
              );
            })}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#27272f] bg-[#0d0d0f] p-6 text-white lg:col-span-5">
          <img
            src="/images/etihad.jpg"
            alt="Stadium atmosphere"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0d0d0f]/95 via-[#0d0d0f]/85 to-[#2e1065]/75" />

          <div className="relative z-10 space-y-4">
            <img
              src="/kombo-logo.png"
              alt="KOMBO"
              className="h-5 w-auto"
            />
            <dl className="space-y-3 pt-2 text-sm">
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-zinc-400">Full Name</dt>
                <dd className="text-right font-semibold text-white">Obi Kevin Nduka</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-zinc-400">Alias</dt>
                <dd className="text-right font-semibold text-white">
                  Ultimate Kombo / Obi Nduka Kelvin
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-zinc-400">Core Teams</dt>
                <dd className="text-right font-semibold text-white">
                  FC Barcelona · Argentina · Nigeria
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <dt className="text-zinc-400">Partners</dt>
                <dd className="text-right font-semibold text-[#c4b5fd]">Ligue 1, 1xBet</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-400">Pillars</dt>
                <dd className="text-right font-semibold text-white">
                  Reactions, All Access, Picks
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Live Social Stats */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          <TrendingUp className="h-4 w-4 text-[#7c3aed]" />
          Audience &amp; Social Reach
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SOCIAL_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#d8d8e0] bg-white p-6"
            >
              <p className="font-display text-3xl font-bold text-[#0d0d0f] sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-2 text-sm font-semibold text-[#0d0d0f]">{stat.label}</p>
              <p className="mt-0.5 text-xs text-[#6e6e77]">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Editorial Pillars */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#d8d8e0] bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#7c3aed]/25 bg-[#f3eeff] text-[#7c3aed]">
            <Globe2 className="h-5 w-5" />
          </div>
          <h3 className="font-display mt-4 text-base font-bold text-[#0d0d0f]">
            Lagos Living Room to Global Stadiums
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e77] sm:text-sm">
            Passionate full-time video reactions exploded across YouTube and TikTok—carrying Obi
            Kevin Nduka pitchside at Champions League nights, AFCON arenas, and European derbies.
          </p>
        </div>
        <div className="rounded-xl border border-[#d8d8e0] bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#7c3aed]/25 bg-[#f3eeff] text-[#7c3aed]">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="font-display mt-4 text-base font-bold text-[#0d0d0f]">
            Culture, Celebrities &amp; Players
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e77] sm:text-sm">
            Bridging football stars, Afrobeats icons, and international creators—turning matchdays
            into unforgettable All Access moments.
          </p>
        </div>
        <div className="rounded-xl border border-[#d8d8e0] bg-white p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#7c3aed]/25 bg-[#f3eeff] text-[#7c3aed]">
            <Award className="h-5 w-5" />
          </div>
          <h3 className="font-display mt-4 text-base font-bold text-[#0d0d0f]">
            High-Trust Community Conversion
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e77] sm:text-sm">
            Fans show up every matchday across Kombo&apos;s Telegram community, podcast debates, and
            partner activations.
          </p>
        </div>
      </section>

      {/* Brand Partnerships */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
          <ShieldCheck className="h-4 w-4 text-[#7c3aed]" />
          Proven Brand Partnerships
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {PARTNERS.map((partner) => (
            <div
              key={partner.name}
              className="rounded-xl border border-[#d8d8e0] bg-white p-7"
            >
              <span className="inline-block rounded-md bg-[#7c3aed] px-3.5 py-1 text-xs font-bold text-white">
                {partner.name}
              </span>
              <h3 className="font-display mt-4 text-base font-bold text-[#0d0d0f]">
                {partner.role}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6e6e77]">
                {partner.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Brand Booking Form */}
      <section id="booking" className="scroll-mt-24 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#7c3aed]">
            Work With Kombo
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#0d0d0f]">
            Book Ultimate Kombo for Your Next Campaign
          </h2>
        </div>
        <BookingForm />
      </section>
    </div>
  );
}
