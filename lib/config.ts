export const CLUSTER = "devnet";
export const PUBLIC_RPC = "https://api.devnet.solana.com";
export const REPO = "https://github.com/kutluhaneth46/ballast";
export const DEMO_VIDEO = "";
export const LINKS = {
  x: "https://x.com/kutluhaneth",
  telegram: "https://t.me/kutluhaneth",
  github: "https://github.com/kutluhaneth46",
  site: "https://kutluhaneth.com",
};
export const COINGECKO_API = "https://www.coingecko.com/en/api";
export const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
export const explorer = (kind: "address" | "tx", id: string, cluster: "devnet" | "mainnet" = "devnet") =>
  `https://explorer.solana.com/${kind}/${id}${cluster === "devnet" ? "?cluster=devnet" : ""}`;
export const solscan = (addr: string) => `https://solscan.io/account/${addr}`;
export const short = (s: string, n = 4) => (s.length > 2 * n + 1 ? `${s.slice(0, n)}…${s.slice(-n)}` : s);
export const jupLink = (mint: string) => `https://jup.ag/swap/${mint}-EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`;

export const SAMPLES = [
  { id: "trader", address: "4GQeEya6ZTwvXre4Br6ZfDyfe2WQMkcDz2QbkJZazVqS" },
  { id: "desk", address: "MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa" },
  { id: "bag", address: "8JhckE5RX7pZno85WzGAPVdLfQ7po4MHmenwXzSockhx" },
] as const;
