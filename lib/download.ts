import type { Report } from "./types";

export function downloadReport(r: Report) {
  const blob = new Blob([JSON.stringify(r)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ballast-${r.wallet.slice(0, 6)}-${r.generatedAt.slice(0, 19).replace(/[:T]/g, "")}.json`;
  a.click();
}

