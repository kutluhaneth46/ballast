import "server-only";

const RPC = process.env.SOLANA_MAINNET_RPC || "https://api.mainnet-beta.solana.com";
const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];

async function call<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const j = (await res.json()) as { result?: T; error?: { message: string } };
  if (!res.ok || j.error || j.result === undefined) throw new Error(j.error?.message ?? `rpc ${res.status}`);
  return j.result;
}

/**
 * Reads the wallet's real balances from Solana mainnet: native SOL plus every SPL
 * and Token 2022 account, summed per mint in raw base units (so scaled UI amounts do not skew it). Used to check the CoinGecko balances.
 */
export async function onchainBalances(owner: string): Promise<{ lamports: bigint; mints: Map<string, bigint>; slot: number } | null> {
  try {
    const [bal, ...lists] = await Promise.all([
      call<{ context: { slot: number }; value: number }>("getBalance", [owner, { commitment: "confirmed" }]),
      ...PROGRAMS.map((p) =>
        call<{ value: { account: { data: { parsed: { info: { mint: string; tokenAmount: { amount: string } } } } } }[] }>(
          "getTokenAccountsByOwner",
          [owner, { programId: p }, { encoding: "jsonParsed", commitment: "confirmed" }],
        ),
      ),
    ]);
    const mints = new Map<string, bigint>();
    for (const l of lists)
      for (const a of l.value) {
        const info = a.account.data.parsed.info;
        mints.set(info.mint, (mints.get(info.mint) ?? BigInt(0)) + BigInt(info.tokenAmount.amount));
      }
    return { lamports: BigInt(bal.value), mints, slot: bal.context.slot };
  } catch (e) {
    if (process.env.BALLAST_DEBUG) console.error("rpc", e);
    return null;
  }
}

export function isAddress(s: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
}
