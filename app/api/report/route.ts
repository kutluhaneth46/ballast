import { NextResponse } from "next/server";
import { buildReport } from "@/lib/server/report";
import { isAddress } from "@/lib/server/rpc";
import { CgError } from "@/lib/server/cg";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const recent = new Map<string, { at: number; body: unknown }>();

export async function GET(req: Request) {
  const w = new URL(req.url).searchParams.get("wallet")?.trim() ?? "";
  if (!isAddress(w)) return NextResponse.json({ error: "invalid_wallet" }, { status: 400 });
  const hit = recent.get(w);
  if (hit && Date.now() - hit.at < 90_000) return NextResponse.json(hit.body, { headers: { "cache-control": "no-store" } });
  try {
    const r = await buildReport(w);
    if (!r.holdings.length) return NextResponse.json({ error: "empty_wallet" }, { status: 404 });
    recent.set(w, { at: Date.now(), body: r });
    if (recent.size > 200) recent.delete(recent.keys().next().value as string);
    return NextResponse.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const status = e instanceof CgError ? (e.status === 404 ? 404 : 502) : 502;
    return NextResponse.json({ error: status === 404 ? "empty_wallet" : "upstream" }, { status });
  }
}
