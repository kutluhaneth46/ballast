import { NextResponse } from "next/server";
import { quoteToUsdc } from "@/lib/server/jup";
import { isAddress } from "@/lib/server/rpc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live Jupiter quote for one trim: sell `amount` raw units of `mint` for USDC. Read only. */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const mint = u.get("mint") ?? "";
  const amount = u.get("amount") ?? "";
  if (!isAddress(mint) || !/^\d{1,30}$/.test(amount)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const q = await quoteToUsdc(mint, amount);
  return NextResponse.json(q, { headers: { "cache-control": "no-store" } });
}
