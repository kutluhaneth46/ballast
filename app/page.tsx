"use client";
import Link from "next/link";
import { useI18n } from "@/components/I18n";
import { Attribution } from "@/components/Attribution";
import { SAMPLES, short } from "@/lib/config";

function LoadLine() {
  return (
    <svg style={{ direction: "ltr" }} viewBox="0 0 320 200" className="w-full h-auto" aria-hidden="true">
      <rect x="0" y="0" width="320" height="200" fill="#12304c" />
      <rect x="0" y="128" width="320" height="72" fill="#0b1f33" />
      <path d="M0 128 Q 40 120 80 128 T 160 128 T 240 128 T 320 128 V200 H0Z" fill="#06121f" opacity="0.6" />
      <g stroke="#f3efe6" strokeWidth="5" fill="none">
        <circle cx="110" cy="100" r="40" />
      </g>
      <rect x="54" y="96" width="112" height="8" fill="#cf3b2f" />
      <g fill="#f3efe6">
        <rect x="196" y="40" width="6" height="96" />
        <rect x="202" y="40" width="44" height="6" />
        <rect x="202" y="70" width="44" height="6" />
        <rect x="202" y="98" width="44" height="6" />
        <rect x="202" y="126" width="44" height="6" />
      </g>
      <g fill="#b8933d" fontFamily="monospace" fontSize="11">
        <text x="252" y="47">POS</text>
        <text x="252" y="77">ES</text>
        <text x="252" y="105">DAYS</text>
        <text x="252" y="133">VOL</text>
      </g>
    </svg>
  );
}

export default function Home() {
  const { t } = useI18n();
  const cards = [
    [t.home.c1t, t.home.c1b, "01"],
    [t.home.c2t, t.home.c2b, "02"],
    [t.home.c3t, t.home.c3b, "03"],
  ];
  return (
    <div className="space-y-8">
      <section className="card overflow-hidden">
        <div className="grid lg:grid-cols-[1.25fr_1fr]">
          <div className="p-6 sm:p-10">
            <div className="eyebrow mb-4">{t.home.eyebrow}</div>
            <h1 className="h1 max-w-[20ch] leading-[1.08]">{t.home.title}</h1>
            <p className="mt-5 text-lg leading-relaxed max-w-[60ch]">{t.home.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/desk" className="btn btn-red px-5 py-2.5">
                {t.home.ctaDesk}
              </Link>
              <Link href="/method" className="btn btn-line px-5 py-2.5">
                {t.home.ctaMethod}
              </Link>
            </div>
            <p className="mt-8 text-sm text-ink-3 max-w-[60ch]">{t.home.who}</p>
          </div>
          <div className="bg-navy-900 flex items-center">
            <LoadLine />
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-6">
        {cards.map(([title, body, n]) => (
          <div key={n} className="card p-6">
            <div className="num text-plim-600 text-sm font-semibold">{n}</div>
            <h2 className="h3 mt-2">{title}</h2>
            <p className="mt-3 leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="h3">{t.home.lineT}</h2>
          <p className="mt-3 leading-relaxed">{t.home.lineB}</p>
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">{t.home.samplesT}</h2>
              <p className="text-sm mt-1">{t.home.samplesB}</p>
            </div>
          </div>
          <ul>
            {SAMPLES.map((s) => (
              <li key={s.id} className="border-t border-rule/60 first:border-t-0">
                <Link href={`/desk?w=${s.address}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-paper/60">
                  <span className="text-ink">{t.home[`sample_${s.id}` as "sample_trader"]}</span>
                  <span className="num text-xs text-ink-3">{short(s.address, 5)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Attribution />
    </div>
  );
}
