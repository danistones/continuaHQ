"use client";

import { useState } from "react";
import { RangeMenu } from "@/components/ingot/axon/RangeMenu";
import { StackedBlocks } from "@/components/ingot/stacked-blocks";

const CURRENT = {
  a: [42, 48, 51, 55, 61, 70, 74, 80, 88, 96, 110, 128],
  b: [8, 9, 7, 11, 10, 12, 9, 14, 11, 13, 12, 14],
};
const PRIOR = {
  a: [30, 34, 36, 40, 44, 49, 52, 58, 63, 70, 76, 84],
  b: [6, 7, 8, 7, 9, 10, 8, 11, 9, 10, 11, 12],
};

export function CyclePanel() {
  const [cycle, setCycle] = useState("Current cycle");
  const series = cycle === "Prior cycle" ? PRIOR : CURRENT;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 lg:flex-row lg:items-start">
      <RangeMenu onChange={setCycle} />
      <div className="min-w-0 flex-1">
        <StackedBlocks key={cycle} a={series.a} b={series.b} nameA="Ready" nameB="Exceptions" />
        <p className="mt-3 max-w-xl text-sm leading-6 text-fu-body">
          {cycle}. Illustrative Harbor College ADN demand. Example capacity is 40 seats. Completion is unknown.
        </p>
      </div>
    </div>
  );
}
