import { NextResponse } from "next/server";
import { listSnaps, readSnap } from "@/lib/server/sponsor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: Request) {
  const sig = new URL(req.url).searchParams.get("sig");
  try {
    if (sig) {
      if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(sig)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
      const s = await readSnap(sig);
      if (!s) return NextResponse.json({ error: "not_found" }, { status: 404 });
      return NextResponse.json(s);
    }
    return NextResponse.json(await listSnaps(), { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}
