"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Report } from "./types";

type Status = "idle" | "loading" | "ready" | "error";
interface Store {
  wallet: string | null;
  report: Report | null;
  status: Status;
  error: string | null;
  load: (w: string, force?: boolean) => Promise<void>;
}
const Ctx = createContext<Store | null>(null);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const cache = useRef(new Map<string, Report>());
  const inflight = useRef<string | null>(null);

  const load = useCallback(async (w: string, force = false) => {
    setWallet(w);
    sessionStorage.setItem("ballast.wallet", w);
    const hit = cache.current.get(w);
    if (hit && !force) {
      setReport(hit);
      setStatus("ready");
      setError(null);
      return;
    }
    if (inflight.current === w) return;
    inflight.current = w;
    setStatus("loading");
    setError(null);
    setReport(null);
    try {
      const res = await fetch(`/api/report?wallet=${encodeURIComponent(w)}`, { cache: "no-store" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "upstream");
      cache.current.set(w, j as Report);
      if (sessionStorage.getItem("ballast.wallet") === w) {
        setReport(j as Report);
        setStatus("ready");
      }
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "upstream");
    } finally {
      inflight.current = null;
    }
  }, []);

  return <Ctx.Provider value={{ wallet, report, status, error, load }}>{children}</Ctx.Provider>;
}

export function useReport() {
  const c = useContext(Ctx);
  if (!c) throw new Error("ReportProvider missing");
  return c;
}

/** Loads the wallet from ?w= or the last one used in this tab. */
export function useWalletParam(): string | null {
  const { load, wallet } = useReport();
  useEffect(() => {
    const u = new URL(window.location.href).searchParams.get("w");
    const w = u ?? sessionStorage.getItem("ballast.wallet");
    if (w && w !== wallet) load(w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return wallet;
}
