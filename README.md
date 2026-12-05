# Ballast

**A liquidity adjusted risk desk for any Solana wallet or treasury.**

Live: https://ballast.kutluhaneth.com

A wallet shows one number. The market will pay you another. Ballast reads any Solana wallet, marks every holding with CoinGecko onchain data, asks Jupiter what you would really receive if you sold each position today, and then measures how much the portfolio can lose on a bad day and how long a full exit would take. Then it lets you draw your own limits, builds the smallest set of sells that brings you back inside them, and lets you sign a snapshot of the risk on Solana.

I built Ballast for the CoinGecko Long Tail hackathon, Trading and Financial Markets track. All code in this repository was written after Dec 1 2026.

![Risk desk](docs/desk.png)

## What it does

| Page | What you get |
| --- | --- |
| Risk desk | Mark value next to live exit value, liquidity haircut, 1 day VaR and Expected Shortfall at 95 and 99, liquidity adjusted VaR, days to exit, effective number of positions, a P&L histogram, a value leak chart and a holdings table with onchain checks and token flags. Every number links to its source. |
| Stress tests | Worst replayed day, SOL falls 25 percent scaled by each beta, every token has its worst day at once, and a liquidity drought where pool depth halves while you sell. |
| Limits and trims | Sliders for position size, daily Expected Shortfall, exit time and participation. A planner finds the smallest sells that fit the limits, quotes each one live on Jupiter and links it to Jupiter. Paper only, Ballast never moves funds. |
| Signed snapshots | The headline numbers of a report written to a Solana devnet memo with the wallet owner's signature. Ballast pays the fee. Each snapshot page reads straight from devnet and verifies a downloaded report file by hash. |
| Method | Every formula, every endpoint and the limits of the method. |

Try it with a public wallet from the home page, no wallet connection needed.

## How the CoinGecko API is used

CoinGecko is the data core. Each report makes dozens of Pro API calls, and every response keeps its `x-request-id`, shown under Sources so any number can be traced.

| Endpoint | Role |
| --- | --- |
| `/onchain/wallets/{address}/balances?networks=solana` | Holdings, balances and USD prices |
| `/onchain/networks/solana/tokens/{mint}/pools` | Pools sorted by 24h volume, reserves and depth for the exit model |
| `/onchain/networks/solana/pools/{pool}/ohlcv/day?token={mint}` | 90 days of daily closes for returns, VaR, ES, beta and stress |
| `/onchain/networks/solana/tokens/{mint}/info` | Mint and freeze authority, holder concentration, GT Score flags |
| `/onchain/networks/solana/tokens/multi/{mints}` | Logos and token metadata |

The key stays on the server. Responses are cached briefly and fetched through a small concurrency pool with retries.

## How Solana is used

* **Mainnet balance check.** Every holding is cross checked against the wallet's token accounts on Solana mainnet, for both the Token and Token 2022 programs plus native SOL, compared in raw base units so scaled UI amounts on tokenized stocks do not cause false alarms. The slot is shown.
* **Live exit routes.** Exit value comes from Jupiter quotes for the full position size into USDC. If the full size has no route, Ballast tries 50, 25 and 10 percent and counts only the routable slice.
* **Wallet connect.** Phantom, Solflare and Backpack.
* **Signed risk snapshots on devnet.** The owner signs a Memo transaction holding the wallet, time, mark, exit, VaR, ES, liquidity adjusted VaR, effective N and a sha256 of the canonical report. A sponsor key pays the fee and partially signs, so no devnet SOL is needed. The snapshots pages list and read these memos directly from devnet.

## The math, briefly

* Returns come from daily closes aligned on the SOL calendar. A day without a candle carries the last close forward and is counted as stale. Days before a token existed use the SOL return and are counted as proxied. Both counts are shown.
* Portfolio returns replay today's weights over 90 days. VaR is the 5 percent quantile with linear interpolation, ES is the mean of days at or below it. Parametric VaR is shown only for comparison.
* Component ES is weight times the mean return on tail days, so the parts sum exactly to total ES.
* Liquidity adjusted VaR adds the cost of exiting now, measured from live quotes.
* Days to exit assumes 10 percent participation in 24h pool volume.
* The trim planner caps slow exits first, then oversized positions, then sells 5 percent slices of the largest ES contributor until ES fits, recomputing historical ES at every step.

The pure math lives in `lib/risk.ts` and is covered by `test/risk.test.ts`.

![Stress tests](docs/stress.png)
![Limits and trims](docs/limits.png)

## Run it locally

```bash
git clone https://github.com/kutluhaneth46/ballast
cd ballast
npm install
cp .env.example .env.local   # add your CoinGecko Pro key and a devnet sponsor keypair
npm run dev
```

`npm test` runs the risk math tests.

Stack: Next.js 16, React 19, Tailwind CSS 4, Chart.js, @solana/web3.js.

## Credits

* Market and onchain data by [CoinGecko](https://www.coingecko.com/en/api). Data provided by CoinGecko.
* Layout adapted from the free [Mosaic Lite](https://github.com/cruip/tailwind-dashboard-template) dashboard template by Cruip, GPL 3.0.
* Swap routes from [Jupiter](https://jup.ag).

Ballast is an analysis tool. Nothing here is financial advice.

Developed by [KutluhanEth](https://kutluhaneth.com) · [X](https://x.com/kutluhaneth) · [Telegram](https://t.me/kutluhaneth) · [GitHub](https://github.com/kutluhaneth46)

## License

GPL 3.0, following the Mosaic Lite template it builds on. See [LICENSE](LICENSE).
