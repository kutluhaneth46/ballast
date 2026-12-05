"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { useI18n } from "./I18n";
import { useReport } from "@/lib/report-store";

const I = {
  home: "M2 7.5 8 2l6 5.5V14H10v-4H6v4H2V7.5Z",
  desk: "M1 13h14v2H1v-2Zm1-2V6h3v5H2Zm4.5 0V2h3v9h-3Zm4.5 0V8h3v3h-3Z",
  stress: "M8 0 0 15h16L8 0Zm-1 5h2v5H7V5Zm0 6.5h2v2H7v-2Z",
  limits: "M0 7h16v2H0V7Zm3-5h2v4H3V2Zm8 8h2v4h-2v-4ZM6 10h2v4H6v-4Zm4-8h2v4h-2V2Z",
  snapshots: "M8 0 1 3v5c0 4 3 7 7 8 4-1 7-4 7-8V3L8 0Zm-1 11L4 8l1.4-1.4L7 8.2l3.6-3.6L12 6l-5 5Z",
  method: "M2 1h9l3 3v11H2V1Zm2 4v1.5h8V5H4Zm0 3v1.5h8V8H4Zm0 3v1.5h5V11H4Z",
};

export function Sidebar({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const { t } = useI18n();
  const path = usePathname();
  const { wallet } = useReport();
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const s = localStorage.getItem("ballast.sidebar");
    if (s !== null) setExpanded(s === "true");
  }, []);
  useEffect(() => {
    localStorage.setItem("ballast.sidebar", String(expanded));
    document.body.classList.toggle("sidebar-expanded", expanded);
  }, [expanded]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [setOpen]);

  const q = wallet ? `?w=${wallet}` : "";
  const groups: { title: string; items: { href: string; key: keyof typeof I; label: string }[] }[] = [
    {
      title: t.nav.groupDesk,
      items: [
        { href: "/", key: "home", label: t.nav.home },
        { href: "/desk" + q, key: "desk", label: t.nav.desk },
        { href: "/stress" + q, key: "stress", label: t.nav.stress },
        { href: "/limits" + q, key: "limits", label: t.nav.limits },
      ],
    },
    {
      title: t.nav.groupProof,
      items: [
        { href: "/snapshots", key: "snapshots", label: t.nav.snapshots },
        { href: "/method", key: "method", label: t.nav.method },
      ],
    },
  ];

  return (
    <div className="min-w-fit">
      <div
        className={`fixed inset-0 bg-navy-950/40 z-40 lg:hidden transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <div
        id="sidebar"
        ref={ref}
        className={`flex flex-col fixed z-40 start-0 top-0 lg:sticky lg:translate-x-0 h-[100dvh] overflow-y-auto no-scrollbar w-64 lg:w-20 lg:sidebar-expanded:!w-64 shrink-0 bg-navy-900 text-navy-200 p-4 transition-all duration-200 ease-in-out ${
          open ? "translate-x-0" : "max-lg:ltr:-translate-x-64 max-lg:rtl:translate-x-64"
        }`}
      >
        <div className="flex items-center justify-between mb-10 pe-3 sm:px-2">
          <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
            <Logo light />
            <span className="text-white font-semibold tracking-wide text-lg lg:hidden lg:sidebar-expanded:inline">Ballast</span>
          </Link>
          <button className="lg:hidden text-navy-300 hover:text-white" onClick={() => setOpen(false)} aria-label="Close">
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M10.7 18.7l1.4-1.4L7.8 13H20v-2H7.8l4.3-4.3-1.4-1.4L4 12z" />
            </svg>
          </button>
        </div>
        <div className="space-y-8 grow">
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="text-[11px] uppercase tracking-[0.16em] text-navy-400 font-semibold ps-3">
                <span className="hidden lg:block lg:sidebar-expanded:hidden text-center w-6" aria-hidden="true">
                  •••
                </span>
                <span className="lg:hidden lg:sidebar-expanded:block">{g.title}</span>
              </h3>
              <ul className="mt-3 space-y-1">
                {g.items.map((it) => {
                  const base = it.href.split("?")[0];
                  const active = base === "/" ? path === "/" : path.startsWith(base);
                  return (
                    <li key={it.key}>
                      <Link
                        href={it.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center ps-3 pe-3 py-2 rounded-lg transition ${
                          active ? "bg-navy-800 text-white shadow-[inset_3px_0_0_var(--color-plim-500)]" : "hover:bg-navy-800/60 hover:text-white"
                        }`}
                      >
                        <svg className={`shrink-0 fill-current ${active ? "text-plim-500" : "text-navy-400"}`} width="16" height="16" viewBox="0 0 16 16">
                          <path d={I[it.key]} />
                        </svg>
                        <span className="text-sm font-medium ms-4 lg:opacity-0 lg:sidebar-expanded:opacity-100 duration-200 truncate">{it.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="pt-3 hidden lg:inline-flex justify-end mt-auto">
          <button className="text-navy-400 hover:text-white px-3 py-2" onClick={() => setExpanded(!expanded)} aria-label="Toggle sidebar">
            <svg className="shrink-0 fill-current sidebar-expanded:rotate-180 rtl:rotate-180 rtl:sidebar-expanded:rotate-0" width="16" height="16" viewBox="0 0 16 16">
              <path d="M15 16a1 1 0 0 1-1-1V1a1 1 0 1 1 2 0v14a1 1 0 0 1-1 1ZM8.586 7H1a1 1 0 1 0 0 2h7.586l-2.793 2.793a1 1 0 1 0 1.414 1.414l4.5-4.5A.997.997 0 0 0 12 8.01M11.924 7.617a.997.997 0 0 0-.217-.324l-4.5-4.5a1 1 0 0 0-1.414 1.414L8.586 7M12 7.99a.996.996 0 0 0-.076-.373Z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
