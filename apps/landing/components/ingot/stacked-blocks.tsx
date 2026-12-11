"use client";
import { useState } from "react";
import { Bar, ChartDefs, GridLines, TipCard, soft, useChartIds } from "./chart-kit";

const LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const A = [42, 48, 51, 55, 61, 70, 74, 80, 88, 96, 110, 128];
const B = [8, 9, 7, 11, 10, 12, 9, 14, 11, 13, 12, 14];

export interface StackedBlocksProps {
  a?: number[];
  b?: number[];
  labels?: string[];
  color?: string;
  nameA?: string;
  nameB?: string;
}

/** Parts of a total over time: separate rounded blocks, saturated base + tint top, 3px white gap. */
export function StackedBlocks({ a = A, b = B, labels = LABELS, color = "#0f766e", nameA = "Ready", nameB = "Exceptions" }: StackedBlocksProps) {
  const ids = useChartIds();
  const [sel, setSel] = useState(Math.max(0, a.length - 1));
  const W = 560;
  const H = 200;
  const gap = 12;
  const g = 3;
  const w = (W - gap * (a.length - 1)) / a.length;
  const max = Math.max(...a.map((v, i) => v + (b[i] ?? 0))) * 1.12;
  return (
    <div className="relative w-full">
      <svg viewBox={"0 0 " + W + " " + (H + 24)} className="w-full overflow-visible" role="img" aria-label="Illustrative application demand">
        <ChartDefs ids={ids} colors={{ a: color }} />
        <GridLines width={W} height={H} rows={4} />
        {a.map((va, i) => {
          const x = i * (w + gap);
          const ha = (va / max) * H;
          const hb = ((b[i] ?? 0) / max) * H;
          return (
            <g key={labels[i] ?? i} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} className="cursor-pointer">
              {i === sel && <rect x={x - gap / 2} y={0} width={w + gap} height={H} style={{ fill: "var(--fu-band)" }} opacity={0.035} rx={6} />}
              <Bar x={x} y={H - ha} w={w} h={ha} r={5} color={color} ids={ids} gradKey="a" />
              <Bar x={x} y={H - ha - g - hb} w={w} h={hb} r={5} color={color} ids={ids} gradKey="a" tint />
              <text x={x + w / 2} y={H + 18} textAnchor="middle" fontSize="11" style={{ fill: i === sel ? "var(--fu-ink)" : "var(--fu-axis)" }}>
                {labels[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <TipCard
        className="absolute left-2 top-2"
        title={(labels[sel] ?? "") + ", total " + ((a[sel] ?? 0) + (b[sel] ?? 0))}
        rows={[
          { label: nameA, value: String(a[sel] ?? 0), color },
          { label: nameB, value: String(b[sel] ?? 0), color: soft(color, 0.7) },
        ]}
      />
    </div>
  );
}
