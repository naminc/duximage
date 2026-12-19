"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, Clipboard, Download, FileArchive, ImagePlus, Images, LockKeyhole, Redo2, RotateCcw, Undo2, UploadCloud } from "lucide-react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { useStore } from "zustand";
import { type ToolId } from "@/features/tools";
import { localized, type Locale } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { Comparison } from "@/components/comparison";
import { type Progress, type ErrorCode, type Options, type ImageInput, type Result, ProcessingError } from "@/lib/contracts";
import { run, download, zipResults } from "@/lib/run";
import { createInput, limits } from "@/lib/validate";
import { displayBytes } from "@/lib/geometry";
import { colorValue, paletteFile } from "@/lib/palette";
import { CropPreview } from "./crop-preview";
import { accepted, Controls } from "./controls";
import { FileList } from "./file-list";
import { optionStore } from "./store";
import { actions, errors } from "./strings";

const liveTools: ToolId[] = ["filters", "watermark", "crop", "resize"];
type Failure = { code: ErrorCode; filename?: string };
const describeError = (error: unknown): Failure => ({
  code: error instanceof ProcessingError ? error.code : "decode",
  filename: error && typeof error === "object" && "filename" in error && typeof error.filename === "string" ? error.filename : undefined
});
const sameOptions = (a: Options, b: Options) => (Object.keys(a) as (keyof Options)[]).every(key => key === "colorSpace" || a[key] === b[key]);

function useUrl(blob?: Blob) {
  const [current, setCurrent] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const entry = { blob, url: URL.createObjectURL(blob) };
    queueMicrotask(() => setCurrent(entry));
    return () => URL.revokeObjectURL(entry.url);
  }, [blob]);
  return current?.blob === blob ? current?.url : undefined;
}

function useSource(file: ImageInput | undefined, tool: ToolId, options: Options, onError: (error: Failure) => void) {
  const [source, setSource] = useState<{ id: string; result: Result }>();
  const [inspection, setInspection] = useState<{ id: string; result: Result }>();
  const baseOptions = useState(options)[0];
  useEffect(() => {
    if (!file) return;
    const controller = new AbortController();
    void run({ tool, options: baseOptions, files: [file], kind: "source" }, controller.signal).then(([result]) => {
      if (!controller.signal.aborted) setSource({ id: file.id, result });
    }).catch(error => { if (!controller.signal.aborted) onError({ ...describeError(error), filename: file.file.name }); });
    if (tool === "remove-metadata") {
      void run({ tool, options: baseOptions, files: [file], kind: "inspect" }, controller.signal).then(([result]) => {
        if (!controller.signal.aborted) setInspection({ id: file.id, result });
      }).catch(() => {});
    }
    return () => controller.abort();
  }, [file, tool, onError, baseOptions]);
  return { source: source?.id === file?.id ? source?.result : undefined, inspection: inspection?.id === file?.id ? inspection?.result : undefined };
}

export function Workspace({ tool, locale, batch }: { tool: ToolId; locale: Locale; batch: boolean }) {
  const [store] = useState(() => optionStore(tool));
  const { options, update, reset, undo, redo, past, future, commit } = useStore(store);
  const [files, setFiles] = useState<ImageInput[]>([]);
  const filesRef = useRef<ImageInput[]>([]);
  const [selectedId, setSelected] = useState("");
  const [activity, setActivity] = useState<Progress>();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<Failure>();
  const [finished, setFinished] = useState<{ results: Result[]; options: Options; files: ImageInput[] }>();
  const [live, setLive] = useState<{ result: Result; options: Options }>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState("");
  const dragDepth = useRef(0);
  const task = useRef<AbortController | null>(null);
  const addingRef = useRef(false);
  const chooser = useRef<HTMLInputElement>(null);
  const selected = files.find(file => file.id === selectedId) ?? files[0];
  const saveError = useCallback((failure: Failure) => setError(failure), []);
  const { source, inspection } = useSource(selected, tool, options, saveError);
  const sourceUrl = useUrl(source?.preview);
  const result = finished?.files === files && sameOptions(finished.options, options) ? finished.results : [];
  const activeResult = result.find(item => item.id === selected?.id) ?? (tool === "image-to-pdf" ? result[0] : undefined);
  const savedUrl = useUrl(activeResult?.blob);
  const renderedUrl = useUrl(activeResult?.preview);
  const resultUrl = renderedUrl ?? (activeResult?.blob?.type.startsWith("image/") ? savedUrl : undefined);
  const previewUrl = useUrl(live && live.result.id === selected?.id && !resultUrl && sameOptions(live.options, options) ? live.result.preview : undefined);
  const reduced = useReducedMotion();
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const busy = Boolean(activity);
  const outputCount = result.filter(item => item.blob).length;
  const offerArchive = outputCount > 0 && tool !== "image-to-pdf";
  const downloadNote = outputCount === 1 && (options.format === "image/avif" || options.format === "image/webp");
  const displayFile = (file: ImageInput | undefined) => file ? displayBytes(file.file.size, locale) : "—";

  const add = useCallback(async (incoming: File[]) => {
    if (!incoming.length || addingRef.current || task.current) return;
    addingRef.current = true;
    setAdding(true);
    setError(undefined);
    const next = batch ? [...filesRef.current] : [];
    let bytes = next.reduce((sum, input) => sum + input.file.size, 0);
    try {
      for (const file of batch ? incoming : incoming.slice(0, 1)) {
        if (next.length >= limits.count || bytes + file.size > limits.batchBytes) { setError({ code: "size", filename: file.name }); break; }
        try {
          const item = await createInput(file);
          next.push(item);
          bytes += file.size;
        } catch (error) { setError({ ...describeError(error), filename: file.name }); }
      }
      if (next.length && (!batch || next.length !== filesRef.current.length)) {
        filesRef.current = next;
        setFiles(next);
        setSelected(next.at(-1)!.id);
        setFinished(undefined);
      }
    } finally { addingRef.current = false; setAdding(false); }
  }, [batch]);

  useEffect(() => {
    function paste(event: ClipboardEvent) {
      const files = Array.from(event.clipboardData?.files ?? []).filter(file => file.type.startsWith("image/"));
      if (files.length) { event.preventDefault(); void add(files); }
    }
    window.addEventListener("paste", paste);
    return () => { window.removeEventListener("paste", paste); task.current?.abort(); };
  }, [add]);

  useEffect(() => {
    if (!selected || busy || !liveTools.includes(tool)) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      void run({ tool, options, files: [selected], kind: "preview", previewEdge: 720 }, controller.signal)
        .then(([result]) => { if (!controller.signal.aborted) setLive({ result, options }); })
        .catch(() => {});
    }, 120);
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [selected, options, tool, busy]);

  function reorder(from: string, to: string) {
    if (from === to || task.current || addingRef.current) return;
    const next = [...filesRef.current];
    const fromIndex = next.findIndex(file => file.id === from);
    const toIndex = next.findIndex(file => file.id === to);
    if (fromIndex < 0 || toIndex < 0) return;
    next.splice(toIndex, 0, next.splice(fromIndex, 1)[0]);
    filesRef.current = next;
    setFiles(next);
    setFinished(undefined);
  }
  function remove(id: string) {
    if (task.current || addingRef.current) return;
    const next = filesRef.current.filter(file => file.id !== id);
    filesRef.current = next;
    setFiles(next);
    setFinished(undefined);
    setError(undefined);
  }
  async function uploadOverlay(file: File) {
    const mode = options.background + "/" + options.watermarkType;
    try {
      await createInput(file);
      const latest = store.getState().options;
      if (mode === latest.background + "/" + latest.watermarkType) { update({ overlay: file }); setError(undefined); }
    } catch (error) { setError({ ...describeError(error), filename: file.name }); }
  }

  const processImages = useCallback(async () => {
    if (task.current || addingRef.current || !files.length) return;
    const controller = new AbortController();
    task.current = controller;
    setError(undefined);
    setFinished(undefined);
    setShowOriginal(false);
    setActivity({ stage: "processing", value: 0 });
    const normalized = { ...options };
    const fallback = { width: 1200, height: 1200, percent: 50, target: 250, fontSize: 54, margin: 12 };
    for (const field of Object.keys(fallback) as (keyof typeof fallback)[]) if (!Number.isFinite(normalized[field])) normalized[field] = fallback[field];
    try {
      const results = await run({ tool, options: normalized, files, kind: "process" }, controller.signal, setActivity);
      if (!controller.signal.aborted) setFinished({ results, options, files });
    } catch (error) { if (!controller.signal.aborted) setError(describeError(error)); }
    finally { if (task.current === controller) { task.current = null; setActivity(undefined); } }
  }, [tool, options, files]);

  function cancel() {
    task.current?.abort();
    task.current = null;
    setActivity(undefined);
    setError({ code: "cancelled" });
  }
  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (event.key === "Escape" && task.current) { cancel(); return; }
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === "Enter") { event.preventDefault(); void processImages(); }
      if ((event.target as HTMLElement).matches("input, textarea, select, [contenteditable]") || task.current) return;
      if (event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) redo(); else undo(); }
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [processImages, redo, undo]);

  async function zip() {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    setError(undefined);
    setActivity({ stage: "export", value: 0 });
    try {
      const blob = await zipResults(result, controller.signal, setActivity);
      if (!controller.signal.aborted) download(blob, "duximage.zip");
    } catch { if (!controller.signal.aborted) setError({ code: "memory" }); }
    finally { if (task.current === controller) { task.current = null; setActivity(undefined); } }
  }

  function exportPalette(kind: "css" | "json") {
    if (!activeResult?.colors?.length) return;
    const contents = paletteFile(activeResult.colors, options.colorSpace, kind);
    download(new Blob([contents], { type: kind === "css" ? "text/css" : "application/json" }), "duximage-palette." + kind);
  }
  async function copy(color: string) {
    try { await navigator.clipboard.writeText(color); setCopied(color); }
    catch { setError({ code: "clipboard" }); }
  }

  const stage = activity?.stage === "download" ? l("Downloading model", "Đang tải mô hình") :
    activity?.stage === "model" ? l("Starting local inference", "Đang khởi chạy AI trên thiết bị") :
    activity?.stage === "export" ? l("Preparing export", "Đang chuẩn bị xuất") : l("Processing", "Đang xử lý");
  const formatLabel = options.format.split("/")[1].toUpperCase();
  const sourceSize = source?.width && source.height ? { width: source.width, height: source.height } : selected?.info;
  const outputLabel = tool === "image-to-pdf" ? "PDF" : tool === "color-palette" ? l("Palette", "Bảng màu") : formatLabel;
  const displayPreview = showOriginal ? sourceUrl : resultUrl ?? previewUrl ?? sourceUrl;
  const compare = resultUrl && sourceUrl && !["crop", "resize"].includes(tool);
  const bytesOut = activeResult?.blob?.size;
  const delta = bytesOut && selected && tool !== "image-to-pdf" ? Math.round((1 - bytesOut / selected.file.size) * 100) : undefined;
  const fileInputId = "duximage-upload";

  return <LazyMotion features={domAnimation}>
    <div className="workspace" aria-busy={busy} onDragEnter={event => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      dragDepth.current++;
      setDragging(true);
    }} onDragOver={event => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }} onDragLeave={event => {
      if (!event.dataTransfer.types.includes("Files")) return;
      if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); }
    }} onDrop={event => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      void add(Array.from(event.dataTransfer.files));
    }}>
      <section className="panel settings-panel" aria-label={l("Settings", "Thiết lập")}>
        <div className="panel-bar settings-heading"><h2>{l("Settings", "Thiết lập")}</h2><div>
          <Button type="button" variant="ghost" size="icon" disabled={busy || !past.length} aria-label={l("Undo", "Hoàn tác")} title={l("Undo", "Hoàn tác")} onClick={undo}><Undo2 size={16} /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={busy || !future.length} aria-label={l("Redo", "Làm lại")} title={l("Redo", "Làm lại")} onClick={redo}><Redo2 size={16} /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={busy} aria-label={l("Reset settings", "Đặt lại thiết lập")} title={l("Reset settings", "Đặt lại thiết lập")} onClick={reset}><RotateCcw size={15} /></Button>
        </div></div>
        <button type="button" className="mobile-settings" aria-expanded={settingsOpen} aria-controls="image-settings" onClick={() => setSettingsOpen(!settingsOpen)}>{l("Settings", "Thiết lập")} <ChevronDown size={17} /></button>
        <fieldset id="image-settings" className={"controls " + (settingsOpen ? "settings-open" : "")} disabled={busy}>
          <legend className="sr-only">{l("Image settings", "Thiết lập ảnh")}</legend>
          <Controls tool={tool} locale={locale} options={options} update={update} size={sourceSize} uploadOverlay={file => void uploadOverlay(file)} />
        </fieldset>
      </section>

      <section className={"panel preview-panel" + (dragging ? " is-dragging" : "")} aria-label={l("Preview", "Xem trước")}>
        <div className="panel-bar"><h2><Images size={17} />{l("Preview", "Xem trước")}</h2>
          {selected && <Button type="button" variant="outline" size="small" disabled={busy || adding} onClick={() => chooser.current?.click()}><ImagePlus size={15} />{batch ? l("Add images", "Thêm ảnh") : l("Replace image", "Đổi ảnh")}</Button>}
        </div>
        <input type="file" id={fileInputId} aria-label={l("Choose image files", "Chọn tệp ảnh")} className="sr-only" tabIndex={-1} ref={chooser} multiple={batch} accept={accepted} onChange={event => { void add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
        <div className={"preview-body " + (selected ? "checker file-preview" : "upload-backdrop")}>
          {!selected ? <div className="upload-empty">
            <div className="upload-icon"><UploadCloud size={29} strokeWidth={1.7} /></div>
            <h3>{l("Drop your images here", "Thả ảnh vào đây")}</h3>
            <p>{l("or choose a file from your device", "hoặc chọn tệp từ thiết bị")}</p>
            <Button type="button" disabled={adding} onClick={() => chooser.current?.click()}><ImagePlus size={16} />{l("Choose images", "Chọn ảnh")}</Button>
            <small>{l("You can also paste an image from your clipboard.", "Bạn cũng có thể dán ảnh từ bảng nhớ tạm.")}</small>
          </div> : tool === "crop" && sourceUrl && sourceSize && !resultUrl ?
            <CropPreview url={sourceUrl} size={sourceSize} options={options} label={l("Crop selection. Arrow keys move, Shift plus arrows resize.", "Vùng chọn cắt ảnh. Phím mũi tên để di chuyển, Shift và phím mũi tên để đổi kích thước.")} update={(crop, record) => update({ crop }, record)} commit={previous => { if (store.getState().options.crop !== previous.crop) commit(previous); }} /> :
            compare && !showOriginal ? <Comparison before={sourceUrl} after={resultUrl} beforeLabel={l("Original", "Ảnh gốc")} afterLabel={l("Output", "Ảnh kết quả")} label={l("Compare original and output", "So sánh ảnh gốc và kết quả")} /> :
            displayPreview ? (

              <m.img key={displayPreview} initial={reduced ? false : { opacity: 0.72 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }} src={displayPreview} alt={selected.file.name} className="workspace-image" draggable={false} />
            ) : <p className="preview-loading">{error ? l("Preview unavailable", "Không thể xem trước") : l("Opening image…", "Đang mở ảnh…")}</p>}
        </div>
        {selected && <div className="preview-caption"><span>{sourceSize?.width} × {sourceSize?.height} px</span>
          {tool !== "crop" && (resultUrl || previewUrl) && <Button type="button" variant="ghost" size="small" aria-pressed={showOriginal} onClick={() => setShowOriginal(!showOriginal)}>{showOriginal ? l("Show output", "Xem kết quả") : l("Show original", "Xem ảnh gốc")}</Button>}
          {tool === "crop" && previewUrl && !resultUrl && <details className="crop-result"><summary>{l("Crop preview", "Xem trước ảnh cắt")}</summary>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={l("Cropped image", "Ảnh đã cắt")} />
          </details>}
        </div>}
        {files.length > 0 && <FileList files={files} selected={selected?.id ?? ""} select={id => { setSelected(id); setShowOriginal(false); }} remove={remove} move={reorder} locale={locale} reorder={tool === "image-to-pdf" && !busy} />}
      </section>

      <section className="panel output-panel" aria-label={l("Output", "Kết quả")}>
        <div className="panel-bar"><h2>{l("Output", "Kết quả")}</h2><span className="output-type">{outputLabel}</span></div>
        <div className="output-content">
          {error && <div role={error.code === "cancelled" ? "status" : "alert"} className={error.code === "cancelled" ? "notice" : "notice error"}>{error.filename && <strong>{error.filename}</strong>}{l(...errors[error.code])}</div>}
          {adding && <p role="status">{l("Checking files…", "Đang kiểm tra tệp…")}</p>}
          {activity && <div className="progress-block" role="status"><span>{stage}{activity.total ? " " + activity.current + "/" + activity.total : activity.value !== undefined ? " · " + Math.round(activity.value * 100) + "%" : "…"}</span><progress max={1} value={activity.value} aria-label={stage} /></div>}
          {activeResult?.blob && <div className="output-stats">
            <dl><div><dt>{l("Original size", "Dung lượng gốc")}</dt><dd>{displayBytes(activeResult.sourceBytes, locale)}</dd></div><div><dt>{l("Output size", "Dung lượng xuất")}</dt><dd>{displayBytes(activeResult.blob.size, locale)}</dd></div>
              {activeResult.width && <div><dt>{l("Dimensions", "Kích thước")}</dt><dd>{activeResult.width} × {activeResult.height}</dd></div>}
              {tool === "compress" && delta !== undefined && <div><dt>{delta < 0 ? l("Size increase", "Tăng dung lượng") : l("Size reduction", "Giảm dung lượng")}</dt><dd>{Math.abs(delta)}%</dd></div>}
              {activeResult.engine && <div><dt>{l("Inference", "Suy luận AI")}</dt><dd>{activeResult.engine === "webgpu" ? "WebGPU" : "WASM"}</dd></div>}
            </dl>
            {activeResult.targetMissed && <p className="notice">{l("The smallest result found is above your target.", "Kết quả nhỏ nhất vẫn vượt dung lượng đích.")}</p>}
            {downloadNote && <p className="output-hint">{l("If the direct download stalls, use Download ZIP.", "Nếu tải trực tiếp bị treo, hãy dùng Tải ZIP.")}</p>}
          </div>}
          {!result.length && !activity && <p className="output-hint">{selected ? l("Adjust the settings, then run the tool to create your output.", "Điều chỉnh thiết lập rồi chạy công cụ để tạo kết quả.") : l("Choose an image to see its output and download options here.", "Chọn ảnh để xem kết quả và tùy chọn tải xuống ở đây.")}</p>}
          {tool === "remove-metadata" && selected && (inspection || activeResult) && <details className="metadata" open={Boolean(activeResult)}>
            <summary>{activeResult ? l("Removed metadata", "Siêu dữ liệu đã xóa") : l("Available metadata", "Siêu dữ liệu hiện có")}</summary>
            {((activeResult ?? inspection)?.metadata?.length ?? 0) > 0 ? <ul>{(activeResult ?? inspection)?.metadata?.map(tag => <li key={tag.name}><span>{tag.name}</span>{!activeResult && tag.value && <span className="metadata-value">{tag.value}</span>}</li>)}</ul> : <p>{l("No supported metadata fields were found.", "Không tìm thấy trường siêu dữ liệu được hỗ trợ.")}</p>}
          </details>}
          {activeResult?.colors && <div className="palette" aria-label={l("Extracted colors", "Màu đã trích xuất")}>
            {activeResult.colors.map(color => {
              const value = colorValue(color, options.colorSpace);
              return <button key={color.join(",")} type="button" aria-label={l("Copy", "Sao chép") + " " + value} onClick={() => void copy(value)}><span style={{ background: colorValue(color, "HEX") }} />{value}{copied === value ? <Check size={14} /> : <Clipboard size={14} />}</button>;
            })}
            {!activeResult.colors.length && <p>{l("No opaque colors were found.", "Không tìm thấy màu ở vùng đục.")}</p>}
            {copied && <span className="sr-only" role="status">{l("Copied", "Đã sao chép")} {copied}</span>}
          </div>}
          {result.length > 1 && <p className="output-hint">{result.length} {l("files ready", "tệp sẵn sàng")} · {displayFile(selected)} {l("selected source", "ảnh gốc đã chọn")}</p>}
        </div>
        <div className="output-actions">
          {busy ? <Button type="button" variant="outline" onClick={cancel}>{l("Cancel", "Hủy")}</Button> : <>
            {activeResult?.blob && savedUrl && <Button asChild><a href={savedUrl} download={activeResult.filename}><Download size={17} />{tool === "image-to-pdf" ? l("Download PDF", "Tải PDF") : l("Download image", "Tải ảnh")}</a></Button>}
            {offerArchive && <Button type="button" variant="outline" onClick={() => void zip()}><FileArchive size={16} />{l("Download ZIP", "Tải ZIP")}</Button>}
            {!!activeResult?.colors?.length && <div className="field-pair"><Button type="button" variant="outline" onClick={() => exportPalette("css")}>{l("Export CSS", "Xuất CSS")}</Button><Button type="button" variant="outline" onClick={() => exportPalette("json")}>{l("Export JSON", "Xuất JSON")}</Button></div>}
            <Button type="button" variant={activeResult ? "outline" : "primary"} disabled={!files.length || adding} onClick={() => void processImages()}>{l(...actions[tool])}<ArrowRight size={17} /></Button>
          </>}
          <small><LockKeyhole size={13} />{l("Processed on your device", "Xử lý trên thiết bị")}</small>
        </div>
      </section>
    </div>
  </LazyMotion>;
}
