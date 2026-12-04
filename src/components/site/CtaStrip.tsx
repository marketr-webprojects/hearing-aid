"use client";

import { Phone } from "lucide-react";
import Link from "next/link";
import { usePhone, useHoliday } from "./SettingsProvider";

export function CtaStrip({
  title = "Ready to Hear Better?",
  subtitle = "Book a hearing assessment with our qualified audiologists.",
}: {
  title?: string;
  subtitle?: string;
}) {
  const { phone, phoneHref } = usePhone();
  const holiday = useHoliday();

  if (!holiday) {
    // Plain brand CTA (festive theme off).
    return (
      <section className="bg-gradient-cta text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-[1fr_auto] md:items-center md:px-6 md:py-20">
          <div>
            <h2 className="text-3xl text-primary-foreground md:text-4xl lg:text-5xl">{title}</h2>
            <p className="mt-4 max-w-xl text-lg text-primary-foreground/90 md:text-xl">{subtitle}</p>
          </div>
          <div className="flex flex-col items-start gap-3 md:items-end">
            <Link
              href="/book"
              className="inline-flex items-center justify-center rounded-full bg-cta px-7 py-4 text-base font-bold text-cta-foreground shadow-soft hover:bg-cta-hover"
            >
              Book My Hearing Test
            </Link>
            <a href={phoneHref} className="inline-flex items-center gap-2 text-lg font-bold text-primary-foreground hover:text-accent">
              <Phone className="size-5" aria-hidden /> {phone}
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Festive CTA: contained rounded card, gold glow over a cranberry gradient.
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div
          className="relative isolate overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white shadow-soft md:px-10 md:py-20"
          style={{
            background:
              "radial-gradient(600px 300px at 80% 20%, rgba(207,169,74,.3), transparent), linear-gradient(135deg, #b3122a, #8a0d20)",
          }}
        >
          <span aria-hidden className="pointer-events-none absolute left-6 top-5 text-4xl opacity-50 md:text-5xl">❄️</span>
          <span aria-hidden className="pointer-events-none absolute right-16 top-6 text-4xl opacity-50 md:text-5xl">⭐</span>
          <span aria-hidden className="pointer-events-none absolute bottom-5 right-8 text-4xl opacity-50 md:text-5xl">🎁</span>

          <h2 className="mx-auto max-w-3xl text-3xl text-white md:text-4xl lg:text-5xl">
            {title} <span aria-hidden>🎄</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[#ffe3e7] md:text-xl">{subtitle}</p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/book"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-base font-bold text-foreground shadow-soft transition hover:-translate-y-0.5"
            >
              <span aria-hidden>🎁</span> Book My Hearing Test
            </Link>
            <a
              href={phoneHref}
              className="relative inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-base font-bold shadow-soft transition hover:-translate-y-0.5"
              style={{ color: "#b3122a" }}
            >
              <span aria-hidden className="absolute -right-2 -top-3 text-lg">🎀</span>
              <Phone className="size-5" aria-hidden /> {phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
