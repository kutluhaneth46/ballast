import { NextResponse } from "next/server";
import { buildSnapshotTx, MEMO_RE } from "@/lib/server/sponsor";
import { isAddress } from "@/lib/server/rpc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  let body: { signer?: string; memo?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const signer = body.signer ?? "";
  const memo = body.memo ?? "";
  if (!isAddress(signer) || !MEMO_RE.test(memo)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const now = Date.now();
  const list = (hits.get(signer) ?? []).filter((x) => now - x < 3_600_000);
  if (list.length >= 12) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  hits.set(signer, [...list, now]);
  try {
    const tx = await buildSnapshotTx(signer, memo);
    return NextResponse.json({ tx }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
