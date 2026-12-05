import "server-only";
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { MEMO_PROGRAM, PUBLIC_RPC } from "../config";

export const MEMO_RE = /^ballast:v1 w=[1-9A-HJ-NP-Za-km-z]{32,44} t=\d{9,11} mark=\d{1,16} exit=\d{1,16} var95=\d{1,16} es95=\d{1,16} lvar95=\d{1,16} eff=\d{1,4}\.\d{2} h=[0-9a-f]{32}$/;

let kp: Keypair | null = null;
export function sponsor(): Keypair {
  if (kp) return kp;
  const raw = process.env.BALLAST_SPONSOR_KEY;
  if (!raw) throw new Error("sponsor not configured");
  kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
  return kp;
}
export const SPONSOR_PUBKEY = process.env.NEXT_PUBLIC_BALLAST_SPONSOR ?? "BVtzzNWtFin6A19Yp8p8doPXL6fcPLSvrrKJqehFLQpA";

export const devnet = new Connection(process.env.SOLANA_DEVNET_RPC || PUBLIC_RPC, "confirmed");

/** Builds the memo transaction: the user's wallet signs the memo, Ballast pays the fee and signs first. */
export async function buildSnapshotTx(signer: string, memo: string): Promise<string> {
  const user = new PublicKey(signer);
  const sp = sponsor();
  const ix = new TransactionInstruction({
    programId: new PublicKey(MEMO_PROGRAM),
    keys: [{ pubkey: user, isSigner: true, isWritable: false }],
    data: Buffer.from(memo, "utf8"),
  });
  const { blockhash, lastValidBlockHeight } = await devnet.getLatestBlockhash("confirmed");
  const tx = new Transaction({ feePayer: sp.publicKey, blockhash, lastValidBlockHeight }).add(ix);
  tx.partialSign(sp);
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
}

export interface Snap {
  sig: string;
  slot: number;
  time: number | null;
  signer: string | null;
  memo: string;
}

function memoFromLogs(logs: string[] | null | undefined): string | null {
  for (const l of logs ?? []) {
    const m = l.match(/^Program log: Memo \(len \d+\): "(.*)"$/);
    if (m && m[1].startsWith("ballast:v1 ")) return m[1];
  }
  return null;
}

export async function readSnap(sig: string): Promise<Snap | null> {
  const tx = await devnet.getParsedTransaction(sig, { maxSupportedTransactionVersion: 0, commitment: "confirmed" });
  if (!tx || tx.meta?.err) return null;
  const memo = memoFromLogs(tx.meta?.logMessages);
  if (!memo) return null;
  const sp = SPONSOR_PUBKEY;
  const signer = tx.transaction.message.accountKeys.find((k) => k.signer && k.pubkey.toBase58() !== sp)?.pubkey.toBase58() ?? null;
  const feePayer = tx.transaction.message.accountKeys[0]?.pubkey.toBase58();
  if (feePayer !== sp) return null;
  return { sig, slot: tx.slot, time: tx.blockTime ?? null, signer, memo };
}

let listCache: { at: number; data: Snap[] } | null = null;
export async function listSnaps(): Promise<Snap[]> {
  if (listCache && Date.now() - listCache.at < 20_000) return listCache.data;
  const sigs = await devnet.getSignaturesForAddress(new PublicKey(SPONSOR_PUBKEY), { limit: 40 });
  const ok = sigs.filter((s) => !s.err);
  const out: Snap[] = [];
  for (const s of ok) {
    if (s.memo && !s.memo.includes("ballast:v1")) continue;
    const r = await readSnap(s.signature).catch(() => null);
    if (r) out.push(r);
  }
  listCache = { at: Date.now(), data: out };
  return out;
}
