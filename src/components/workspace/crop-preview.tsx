"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { clamp, constrainCrop, rotatedSize } from "@/lib/geometry";
import type { Crop, Options, Size } from "@/lib/contracts";

type Drag = { x: number; y: number; crop: Crop; mode: "move" | "resize" | "draw" };
export function CropPreview({ url, size, options, label, update, commit }: { url: string; size: Size; options: Options; label: string; update: (crop: Crop, record: boolean) => void; commit: (previous: Options) => void }) {
  const drag = useRef<{ start: Drag; previous: Options } | null>(null);
  const dimensions = rotatedSize(size, options.rotation);
  const crop = constrainCrop(options.crop, dimensions, options.ratio);
  const swapped = options.rotation % 180 !== 0;

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: clamp((event.clientX - box.left) / box.width, 0, 1), y: clamp((event.clientY - box.top) / box.height, 0, 1) };
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const mode = (event.target as HTMLElement).closest<HTMLElement>("[data-mode]")?.dataset.mode as Drag["mode"] | undefined;
    drag.current = { start: { ...point(event), crop, mode: mode ?? "draw" }, previous: options };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const { start } = drag.current;
    const at = point(event);
    const dx = at.x - start.x, dy = at.y - start.y;
    let candidate = start.crop;
    if (start.mode === "move") candidate = { ...candidate, x: clamp(candidate.x + dx, 0, 1 - candidate.width), y: clamp(candidate.y + dy, 0, 1 - candidate.height) };
    if (start.mode === "resize") candidate = { ...candidate, width: candidate.width + dx, height: candidate.height + dy };
    if (start.mode === "draw") candidate = { x: Math.min(start.x, at.x), y: Math.min(start.y, at.y), width: Math.abs(dx), height: Math.abs(dy) };
    update(constrainCrop(candidate, dimensions, options.ratio), false);
  }
  function finish() {
    if (!drag.current) return;
    const { previous } = drag.current;
    drag.current = null;
    commit(previous);
  }
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = direction[event.key];
    if (!delta) return;
    event.preventDefault();
    const step = 0.02;
    const next = event.shiftKey
      ? { ...crop, width: crop.width + delta[0] * step, height: crop.height + delta[1] * step }
      : { ...crop, x: clamp(crop.x + delta[0] * step, 0, 1 - crop.width), y: clamp(crop.y + delta[1] * step, 0, 1 - crop.height) };
    update(constrainCrop(next, dimensions, options.ratio), true);
  }

  const maxWidth = Math.min(640, 420 * dimensions.width / dimensions.height);
  return <div className="crop-preview checker" style={{ aspectRatio: dimensions.width + "/" + dimensions.height, width: maxWidth }} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={url} alt="" draggable={false} style={{ width: (swapped ? dimensions.height / dimensions.width * 100 : 100) + "%", height: (swapped ? dimensions.width / dimensions.height * 100 : 100) + "%", transform: "translate(-50%,-50%) scale(" + (options.flipX ? -1 : 1) + "," + (options.flipY ? -1 : 1) + ") rotate(" + options.rotation + "deg)" }} />
    <div role="group" tabIndex={0} aria-label={label} className="crop-box" data-mode="move" onKeyDown={keyDown} style={{ left: crop.x * 100 + "%", top: crop.y * 100 + "%", width: crop.width * 100 + "%", height: crop.height * 100 + "%" }}><span data-mode="resize" /></div>
  </div>;
}
