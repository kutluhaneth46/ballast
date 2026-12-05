"use client";
import { useEffect, useRef } from "react";
import {
  Chart,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
  type ChartConfiguration,
} from "chart.js";

Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler);
Chart.defaults.font.family = "var(--font-plex-mono), ui-monospace, monospace";
Chart.defaults.font.size = 11;
Chart.defaults.color = "#6b7783";

export function ChartCanvas({ config, height = 260 }: { config: ChartConfiguration; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const c = new Chart(ref.current, config);
    return () => c.destroy();
  }, [config]);
  return (
    <div style={{ height }} className="relative">
      <canvas ref={ref} />
    </div>
  );
}

export const C = {
  navy: "#0b1f33",
  navy5: "#4a77a2",
  red: "#cf3b2f",
  redSoft: "rgba(207,59,47,0.75)",
  sea: "#3a8b8d",
  seaSoft: "rgba(58,139,141,0.7)",
  brass: "#b8933d",
  grid: "rgba(20,33,46,0.07)",
};
