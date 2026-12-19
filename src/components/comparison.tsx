"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Comparison({ before, after, beforeLabel, afterLabel, label, className = "" }: { before: string; after: string; beforeLabel: string; afterLabel: string; label: string; className?: string }) {
  const [split, setSplit] = useState(52);
  return <div className={"comparison checker " + className}>
    {/* Native images support blob URLs and keep the two frames identically sized. */}
    {/* eslint-disable @next/next/no-img-element */}
    <img src={after} alt="" draggable={false} />
    <div className="comparison-before" style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}><img src={before} alt="" draggable={false} /></div>
    <span className="comparison-label before-label">{beforeLabel}</span><span className="comparison-label after-label">{afterLabel}</span>
    <div className="comparison-line" style={{ left: split + "%" }} aria-hidden="true"><span><ChevronLeft size={13} /><ChevronRight size={13} /></span></div>
    <input type="range" min={0} max={100} value={split} aria-label={label} aria-valuetext={split + "%"} onChange={event => setSplit(Number(event.target.value))} />
  </div>;
}
