import { test } from "node:test";
import assert from "node:assert/strict";
import { align, componentEs, cpmmOut, dailyReturns, portfolioReturns, quantile, tailStats, beta, planTrims, DAY } from "../lib/risk";

const day0 = 1_700_000_000 - (1_700_000_000 % DAY);
const mk = (closes: number[], start = day0) => closes.map((c, i) => ({ t: start + i * DAY, c }));

test("days without trades carry the last close forward", () => {
  const r = dailyReturns([{ t: day0, c: 1 }, { t: day0 + DAY, c: 1.1 }, { t: day0 + 3 * DAY, c: 1.21 }]);
  assert.equal(r.size, 3);
  assert.ok(Math.abs(r.get(day0 + DAY)! - 0.1) < 1e-12);
  assert.equal(r.get(day0 + 2 * DAY), 0);
  assert.ok(Math.abs(r.get(day0 + 3 * DAY)! - 0.1) < 1e-12);
});

test("quantile type 7 matches the textbook example", () => {
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
  assert.ok(Math.abs(quantile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.05) - 1.45) < 1e-12);
});

test("align fills missing days with the proxy and counts them", () => {
  const sol = mk([100, 110, 99, 99, 108.9]);
  const young = mk([1, 2, 1], day0 + 2 * DAY);
  const al = align([{ key: "SOL", candles: sol }, { key: "Y", candles: young }], "SOL", 90);
  assert.equal(al.days.length, 4);
  assert.equal(al.proxied.Y, 2);
  assert.ok(Math.abs(al.returns.Y[0] - 0.1) < 1e-12);
  assert.ok(Math.abs(al.returns.Y[2] - 1) < 1e-12);
});

test("component ES adds up to ES95 exactly", () => {
  const n = 60;
  const a = mk(Array.from({ length: n }, (_, i) => 100 * (1 + 0.03 * Math.sin(i * 1.7))));
  const b = mk(Array.from({ length: n }, (_, i) => 5 * (1 + 0.08 * Math.cos(i * 0.9))));
  const al = align([{ key: "A", candles: a }, { key: "B", candles: b }], "A", 90);
  const w = { A: 0.6, B: 0.4 };
  const pr = portfolioReturns(al, w);
  const ts = tailStats(pr);
  const c = componentEs(al, w, ts.tail95);
  assert.ok(Math.abs(c.A + c.B - ts.es95) < 1e-12);
  assert.ok(ts.es95 >= ts.var95);
  assert.ok(ts.var99 >= ts.var95);
});

test("constant product output", () => {
  assert.ok(Math.abs(cpmmOut(100, 100, 0) - 50) < 1e-12);
  assert.ok(Math.abs(cpmmOut(1, 1e9, 0.0025) - 0.9975) < 1e-6);
  assert.equal(cpmmOut(10, 0, 0), 0);
});

test("beta of a series against itself is one", () => {
  const x = [0.01, -0.02, 0.03, 0.005];
  assert.ok(Math.abs(beta(x, x) - 1) < 1e-12);
  assert.ok(Math.abs(beta(x.map((v) => 2 * v), x) - 2) < 1e-12);
});

test("trim plan meets the position cap and lowers ES", () => {
  const n = 80;
  const sol = mk(Array.from({ length: n }, (_, i) => 100 * (1 + 0.04 * Math.sin(i))));
  const meme = mk(Array.from({ length: n }, (_, i) => 1 * (1 + 0.3 * Math.sin(i * 1.3))));
  const usdc = mk(Array.from({ length: n }, () => 1));
  const al = align([{ key: "SOL", candles: sol }, { key: "M", candles: meme }, { key: "USDC", candles: usdc }], "SOL", 90);
  const res = planTrims(
    [
      { key: "SOL", value: 400, stable: false, vol24: 1e9 },
      { key: "M", value: 600, stable: false, vol24: 1e9 },
    ],
    al,
    { maxPosition: 0.4, maxEs95: 0.05, maxDaysToExit: 1, participation: 0.1 },
    "USDC",
  );
  assert.ok(res.after.M <= 400 + 1e-6);
  assert.ok(res.es95After <= 0.05 + 1e-9 || res.after.M < 1);
  assert.ok(res.es95After < res.es95Before);
});
