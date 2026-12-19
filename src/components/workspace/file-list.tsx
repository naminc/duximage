"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUp, GripVertical, ImageIcon, X } from "lucide-react";
import { localized, type Locale } from "@/i18n/config";
import { displayBytes } from "@/lib/geometry";
import type { ImageInput } from "@/lib/contracts";
import { Button } from "@/components/ui/button";

export function FileList({ files, selected, select, remove, move, locale, reorder }: { files: ImageInput[]; selected: string; select: (id: string) => void; remove: (id: string) => void; move: (from: string, to: string) => void; locale: Locale; reorder: boolean }) {
  const drag = useRef("");
  const l = (en: string, vi: string) => localized(locale, en, vi);
  return <ul className="file-list" aria-label={l("Selected files", "Tệp đã chọn")}>{files.map((item, index) => <li key={item.id} className={selected === item.id ? "file-active" : ""} draggable={reorder} onDragStart={event => { drag.current = item.id; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.id); }} onDragEnd={() => { drag.current = ""; }} onDragOver={event => { if (drag.current) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={event => { if (drag.current) { event.preventDefault(); event.stopPropagation(); move(drag.current, item.id); drag.current = ""; } }}>
    {reorder && <GripVertical size={15} aria-hidden="true" />}
    <button className="file-select" type="button" onClick={() => select(item.id)} aria-pressed={selected === item.id}><ImageIcon size={16} aria-hidden="true" /><span><strong title={item.file.name}>{item.file.name}</strong><small>{displayBytes(item.file.size, locale)}</small></span></button>
    {reorder && <>
      <Button size="icon" variant="ghost" type="button" aria-label={l("Move up", "Đưa lên") + " " + item.file.name} disabled={index === 0} onClick={() => move(item.id, files[index - 1].id)}><ArrowUp size={15} /></Button>
      <Button size="icon" variant="ghost" type="button" aria-label={l("Move down", "Đưa xuống") + " " + item.file.name} disabled={index === files.length - 1} onClick={() => move(item.id, files[index + 1].id)}><ArrowDown size={15} /></Button>
    </>}
    <Button size="icon" variant="ghost" type="button" aria-label={l("Remove", "Xóa") + " " + item.file.name} onClick={() => remove(item.id)}><X size={16} /></Button>
  </li>)}</ul>;
}
