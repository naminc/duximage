"use client";

import { FlipHorizontal2, FlipVertical2, RotateCcw } from "lucide-react";
import { localized, type Locale } from "@/i18n/config";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { defaults, formats, type FilterName, type Format, type Options, type Size } from "@/lib/contracts";
import { constrainCrop, rotatedSize } from "@/lib/geometry";
import type { ToolId } from "@/features/tools";

const labels: Record<FilterName, [string, string]> = {
  brightness: ["Brightness", "Độ sáng"], contrast: ["Contrast", "Tương phản"], saturation: ["Saturation", "Độ bão hòa"], exposure: ["Exposure", "Phơi sáng"], temperature: ["Temperature", "Nhiệt độ màu"], grayscale: ["Grayscale", "Thang xám"], sepia: ["Sepia", "Nâu cổ"], blur: ["Blur", "Độ mờ"]
};
export const accepted = ".jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,.heic,.heif,image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/heic,image/heif";
const formatNames: Record<Format, string> = { "image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WebP", "image/avif": "AVIF", "image/bmp": "BMP", "image/gif": "GIF" };

function Numeric({ label, value, min, max, set }: { label: string; value: number; min: number; max: number; set: (n: number) => void }) {
  return <Field label={label}><Input type="number" min={min} max={max} value={Number.isNaN(value) ? "" : value} onChange={event => set(event.target.valueAsNumber)} onBlur={event => { const n = event.target.valueAsNumber; const valid = Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : min; if (n !== valid) set(valid); }} /></Field>;
}

function Range({ label, value, min, max, set, unit = "" }: { label: string; value: number; min: number; max: number; set: (n: number) => void; unit?: string }) {
  return <Field label={label} value={value + unit}><input type="range" min={min} max={max} value={value} onChange={event => set(Number(event.target.value))} /></Field>;
}
function Check({ label, value, set }: { label: string; value: boolean; set: (v: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={value} onChange={event => set(event.target.checked)} />{label}</label>;
}

type Props = { tool: ToolId; locale: Locale; options: Options; update: (patch: Partial<Options>) => void; size?: Size; uploadOverlay: (file: File) => void };

export function Controls({ tool, locale, options: o, update, size, uploadOverlay }: Props) {
  const l = (en: string, vi: string) => localized(locale, en, vi);
  const set = <K extends keyof Options>(key: K) => (value: Options[K]) => update({ [key]: value });
  const supportsQuality = !["image/png", "image/bmp", "image/gif"].includes(o.format);
  const quality = <Range label={l("Quality", "Chất lượng")} min={1} max={100} value={Math.round(o.quality * 100)} set={value => set("quality")(value / 100)} unit="%" />;
  const customImage = (label: string) => <Field label={label}><input type="file" accept={accepted} onChange={event => { if (event.target.files?.[0]) uploadOverlay(event.target.files[0]); event.target.value = ""; }} />{o.overlay && <small>{o.overlay.name}</small>}</Field>;
  const formatsForTool = tool === "convert" ? formats : tool === "remove-background" ? ["image/png", "image/webp"] as const : ["image/jpeg", "image/png", "image/webp"] as const;
  const format = <Field label={l("Output format", "Định dạng xuất")}><Select value={o.format} onChange={event => set("format")(event.target.value as Format)}>{formatsForTool.map(f => <option key={f} value={f}>{formatNames[f]}</option>)}</Select></Field>;

  switch (tool) {
    case "compress": return <>
      {format}
      <Field label={l("Compression mode", "Chế độ nén")}><Select value={o.compression} onChange={event => set("compression")(event.target.value as Options["compression"])}><option value="quality">{l("Adjust quality", "Chỉnh chất lượng")}</option><option value="target">{l("Target file size", "Dung lượng đích")}</option></Select></Field>
      {o.compression === "target" ? <Numeric label={l("Target size (KB)", "Dung lượng đích (KB)")} value={o.target} min={1} max={32768} set={set("target")} /> : supportsQuality && quality}
      <p className="control-note">{o.format === "image/png" ? l("PNG uses lossless compression. File-size targets depend on the image content.", "PNG nén không mất dữ liệu. Dung lượng đạt được tùy nội dung ảnh.") : l("Lower quality usually produces a smaller file.", "Chất lượng thấp thường tạo tệp nhỏ hơn.")}</p>
    </>;
    case "convert": return <>{format}{supportsQuality && quality}<p className="control-note">{l("Animated images become one frame. JPEG and BMP flatten transparency onto white. GIF supports one-bit transparency. HEIC input depends on your browser.", "Ảnh động chỉ xuất một khung hình. JPEG và BMP thay vùng trong suốt bằng nền trắng. GIF hỗ trợ trong suốt 1 bit. Nhập HEIC tùy trình duyệt.")}</p></>;
    case "resize": return <>
      <Field label={l("Resize by", "Đổi kích thước theo")}><Select value={o.resizeMode} onChange={event => set("resizeMode")(event.target.value as Options["resizeMode"])}><option value="pixels">{l("Pixels", "Pixel")}</option><option value="percent">{l("Percentage", "Phần trăm")}</option></Select></Field>
      {o.resizeMode === "pixels" ? <>
        <Field label={l("Social presets", "Mẫu mạng xã hội")}><Select value={o.lock ? "" : o.width + "x" + o.height} onChange={event => {
          if (!event.target.value) return;
          const [width, height] = event.target.value.split("x").map(Number);
          update({ width, height, lock: false, preventUpscale: false });
        }}>
          <option value="">{l("Custom dimensions", "Kích thước tùy chỉnh")}</option><option value="1080x1080">Instagram · 1080 × 1080</option><option value="1080x1920">Stories · 1080 × 1920</option><option value="1200x630">Open Graph · 1200 × 630</option><option value="1280x720">YouTube · 1280 × 720</option>
        </Select></Field>
        <div className="field-pair"><Numeric label={l("Width (px)", "Chiều rộng (px)")} value={o.width} min={1} max={8192} set={set("width")} /><Numeric label={l("Height (px)", "Chiều cao (px)")} value={o.height} min={1} max={8192} set={set("height")} /></div>
        <Check label={l("Lock aspect ratio", "Khóa tỷ lệ")} value={o.lock} set={set("lock")} />
      </> : <Numeric label={l("Scale (%)", "Tỷ lệ (%)")} value={o.percent} min={1} max={400} set={set("percent")} />}
      <Check label={l("Prevent upscaling", "Không phóng to ảnh")} value={o.preventUpscale} set={set("preventUpscale")} />{format}
    </>;
    case "crop": {
      const dimensions = rotatedSize(size ?? { width: 1, height: 1 }, o.rotation);
      return <>
        <Field label={l("Aspect ratio", "Tỷ lệ khung hình")}><Select value={o.ratio} onChange={event => {
          const ratio = event.target.value;
          update({ ratio, crop: constrainCrop(defaults(tool).crop, dimensions, ratio) });
        }}><option value="free">{l("Freeform", "Tự do")}</option>{["1:1", "4:3", "16:9", "9:16", "3:2"].map(ratio => <option key={ratio}>{ratio}</option>)}</Select></Field>
        <div className="setting-buttons">
          <Button size="icon" variant="outline" type="button" title={l("Rotate 90°", "Xoay 90°")} aria-label={l("Rotate 90°", "Xoay 90°")} onClick={() => {
            const rotation = (o.rotation + 90) % 360;
            update({ rotation, crop: constrainCrop(defaults(tool).crop, rotatedSize(size ?? { width: 1, height: 1 }, rotation), o.ratio) });
          }}><RotateCcw size={17} /></Button>
          <Button size="icon" variant="outline" type="button" aria-pressed={o.flipX} title={l("Flip horizontally", "Lật ngang")} aria-label={l("Flip horizontally", "Lật ngang")} onClick={() => set("flipX")(!o.flipX)}><FlipHorizontal2 size={17} /></Button>
          <Button size="icon" variant="outline" type="button" aria-pressed={o.flipY} title={l("Flip vertically", "Lật dọc")} aria-label={l("Flip vertically", "Lật dọc")} onClick={() => set("flipY")(!o.flipY)}><FlipVertical2 size={17} /></Button>
        </div>
        <p className="control-note">{l("Drag the selection to move it or drag a corner to resize. Use arrow keys when the selection is focused.", "Kéo vùng chọn để di chuyển hoặc kéo góc để đổi kích thước. Dùng phím mũi tên khi vùng chọn được lấy nét.")}</p>{format}
      </>;
    }
    case "filters": return <>{(Object.keys(labels) as FilterName[]).map(filter => <Range key={filter} label={l(...labels[filter])} min={["grayscale", "sepia", "blur"].includes(filter) ? 0 : -100} max={filter === "blur" ? 32 : 100} value={o.filters[filter]} set={value => update({ filters: { ...o.filters, [filter]: value } })} />)}{format}</>;
    case "watermark": return <>
      <Field label={l("Watermark type", "Loại hình mờ")}><Select value={o.watermarkType} onChange={event => update({ watermarkType: event.target.value as Options["watermarkType"], overlay: undefined })}><option value="text">{l("Text", "Chữ")}</option><option value="image">{l("Image", "Ảnh")}</option></Select></Field>
      {o.watermarkType === "text" ? <>
        <Field label={l("Watermark text", "Nội dung hình mờ")}><Input value={o.text} maxLength={120} onChange={event => set("text")(event.target.value)} /></Field>
        <div className="field-pair"><Numeric label={l("Font size (px)", "Cỡ chữ (px)")} value={o.fontSize} min={1} max={700} set={set("fontSize")} /><Field label={l("Text color", "Màu chữ")}><Input type="color" value={o.color} onChange={event => set("color")(event.target.value)} /></Field></div>
      </> : <>{customImage(l("Watermark image", "Ảnh hình mờ"))}<Range label={l("Scale", "Tỷ lệ")} value={o.scale} min={1} max={100} unit="%" set={set("scale")} /></>}
      <Range label={l("Opacity", "Độ đậm")} value={Math.round(o.opacity * 100)} min={0} max={100} unit="%" set={n => set("opacity")(n / 100)} />
      <Range label={l("Rotation", "Góc xoay")} value={o.markAngle} min={-180} max={180} unit="°" set={set("markAngle")} />
      <Check label={l("Repeat pattern", "Lặp hình mờ")} value={o.repeat} set={set("repeat")} />
      {!o.repeat && <Field label={l("Position", "Vị trí")}><Select value={o.position} onChange={event => set("position")(event.target.value)}>
        {[["top-left", "Top left", "Trên trái"], ["top-right", "Top right", "Trên phải"], ["center", "Center", "Giữa"], ["bottom-left", "Bottom left", "Dưới trái"], ["bottom-right", "Bottom right", "Dưới phải"]].map(([key, en, vi]) => <option key={key} value={key}>{l(en, vi)}</option>)}
      </Select></Field>}{format}
    </>;
    case "remove-background": return <>
      <Field label={l("Background", "Nền")}><Select value={o.background} onChange={event => set("background")(event.target.value as Options["background"])}><option value="transparent">{l("Transparent", "Trong suốt")}</option><option value="solid">{l("Solid color", "Màu đơn")}</option><option value="gradient">{l("Gradient", "Dải màu")}</option><option value="image">{l("Custom image", "Ảnh tùy chỉnh")}</option></Select></Field>
      {["solid", "gradient"].includes(o.background) && <Field label={o.background === "gradient" ? l("Start color", "Màu đầu") : l("Background color", "Màu nền")}><Input type="color" value={o.backgroundColor} onChange={event => set("backgroundColor")(event.target.value)} /></Field>}
      {o.background === "gradient" && <Field label={l("End color", "Màu cuối")}><Input type="color" value={o.gradientColor} onChange={event => set("gradientColor")(event.target.value)} /></Field>}
      {o.background === "image" && customImage(l("Background image", "Ảnh nền"))}{format}
      <p className="control-note">{l("The first run downloads a 4.6 MB model and the inference runtime. The model is cached when browser storage is available.", "Lần đầu sẽ tải mô hình 4,6 MB và trình chạy AI. Mô hình được lưu nếu trình duyệt cho phép.")}</p>
    </>;
    case "remove-metadata": return <>{format}<p className="control-note">{l("The new image is built from pixels. Embedded source metadata, including GPS and camera information, is discarded.", "Ảnh mới được tạo từ điểm ảnh. Dữ liệu gốc được nhúng, gồm GPS và thông tin máy ảnh, sẽ bị loại bỏ.")}</p></>;
    case "image-to-pdf": return <>
      <Field label={l("Page size", "Khổ giấy")}><Select value={o.paper} onChange={event => set("paper")(event.target.value as Options["paper"])}><option value="a4">A4</option><option value="letter">US Letter</option><option value="a5">A5</option></Select></Field>
      <Field label={l("Orientation", "Hướng giấy")}><Select value={o.orientation} onChange={event => set("orientation")(event.target.value as Options["orientation"])}><option value="portrait">{l("Portrait", "Dọc")}</option><option value="landscape">{l("Landscape", "Ngang")}</option></Select></Field>
      <Numeric label={l("Margins (mm)", "Lề (mm)")} min={0} max={50} value={o.margin} set={set("margin")} />{quality}
      <p className="control-note">{l("Drag files in the list to change page order.", "Kéo ảnh trong danh sách để đổi thứ tự trang.")}</p>
    </>;
    case "color-palette": return <>
      <Range label={l("Number of colors", "Số lượng màu")} value={o.colors} min={3} max={12} set={set("colors")} />
      <Field label={l("Color format", "Định dạng màu")}><Select value={o.colorSpace} onChange={event => set("colorSpace")(event.target.value as Options["colorSpace"])}><option>HEX</option><option>RGB</option><option>HSL</option></Select></Field>
    </>;
  }
}
