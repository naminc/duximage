import { canvas, release, type Canvas, type Context } from "./canvas";
import { ProcessingError, type Options } from "./contracts";
import { clamp } from "./geometry";

function blur(data: ImageData, other: ImageData, radius: number) {
  const pass = (source: ImageData, target: ImageData, horizontal: boolean) => {
    const length = horizontal ? data.width : data.height;
    const lines = horizontal ? data.height : data.width;
    const stride = horizontal ? 4 : data.width * 4;
    const lineStride = horizontal ? data.width * 4 : 4;
    for (let line = 0; line < lines; line++) {
      const start = line * lineStride;
      let red = 0, green = 0, blue = 0, alpha = 0;
      const adjust = (position: number, sign: number) => {
        const index = start + clamp(position, 0, length - 1) * stride;
        const weight = source.data[index + 3] * sign;
        red += source.data[index] * weight;
        green += source.data[index + 1] * weight;
        blue += source.data[index + 2] * weight;
        alpha += weight;
      };
      for (let position = -radius; position <= radius; position++) adjust(position, 1);
      for (let position = 0; position < length; position++) {
        const index = start + position * stride;
        if (alpha) {
          target.data[index] = red / alpha;
          target.data[index + 1] = green / alpha;
          target.data[index + 2] = blue / alpha;
        }
        target.data[index + 3] = alpha / (2 * radius + 1);
        adjust(position - radius, -1);
        adjust(position + radius + 1, 1);
      }
    }
  };
  pass(data, other, true);
  pass(other, data, false);
}

export function applyFilters(context: Context, filters: Options["filters"], scale: number) {
  if (!Object.values(filters).some(Boolean)) return;
  const { width, height } = context.canvas;
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const light = (1 + filters.brightness / 100) * 2 ** (filters.exposure / 50);
  const contrast = 1 + filters.contrast / 100;
  const saturation = (1 + filters.saturation / 100) * (1 - filters.grayscale / 100);
  const warm = filters.temperature / 2;
  const sepia = filters.sepia / 100;
  for (let index = 0; index < data.length; index += 4) {
    if (!data[index + 3]) continue;
    const red = (data[index] * light - 128) * contrast + 128;
    const green = (data[index + 1] * light - 128) * contrast + 128;
    const blue = (data[index + 2] * light - 128) * contrast + 128;
    const luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const r = luma + (red - luma) * saturation + warm;
    const g = luma + (green - luma) * saturation;
    const b = luma + (blue - luma) * saturation - warm;
    data[index] = r * (1 - sepia) + (r * 0.393 + g * 0.769 + b * 0.189) * sepia;
    data[index + 1] = g * (1 - sepia) + (r * 0.349 + g * 0.686 + b * 0.168) * sepia;
    data[index + 2] = b * (1 - sepia) + (r * 0.272 + g * 0.534 + b * 0.131) * sepia;
  }
  const radius = filters.blur ? Math.max(1, Math.round(filters.blur * scale)) : 0;
  if (radius) blur(image, context.createImageData(width, height), radius);
  context.putImageData(image, 0, 0);
}

export function watermark(context: Context, options: Options, scale: number, overlay?: { image: CanvasImageSource; width: number; height: number }) {
  if (options.watermarkType === "image" && !overlay) throw new ProcessingError("missing-overlay");
  if (options.watermarkType === "text" && !options.text.trim()) throw new ProcessingError("missing-text");
  const { width, height } = context.canvas;
  const margin = Math.min(width, height) * 0.045;
  const size = Math.max(1, options.fontSize * scale);
  context.font = "650 " + size + "px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  const markW = overlay ? width * options.scale / 100 : Math.min(width * 0.92, context.measureText(options.text).width);
  const markH = overlay ? markW * overlay.height / overlay.width : size;
  const fit = Math.min(1, (height - 2 * margin) / markH, (width - 2 * margin) / markW);
  const w = markW * fit, h = markH * fit;
  const angle = options.markAngle * Math.PI / 180;
  const extentX = (Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle))) / 2;
  const extentY = (Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))) / 2;
  const draw = (x: number, y: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.globalAlpha = options.opacity;
    if (overlay) context.drawImage(overlay.image, -w / 2, -h / 2, w, h);
    else { context.fillStyle = options.color; context.font = "650 " + h + "px system-ui, sans-serif"; context.fillText(options.text, 0, 0, w); }
    context.restore();
  };
  if (options.repeat) {
    const stepX = Math.max(2 * extentX + margin * 2, width / 12);
    const stepY = Math.max(2 * extentY + margin * 2, height / 12);
    for (let y = stepY / 2; y < height; y += stepY) {
      for (let x = stepX / 2; x < width; x += stepX) draw(x, y);
    }
  } else {
    const x = options.position.includes("left") ? extentX + margin : options.position.includes("right") ? width - extentX - margin : width / 2;
    const y = options.position.startsWith("top") ? extentY + margin : options.position.startsWith("bottom") ? height - extentY - margin : height / 2;
    draw(clamp(x, Math.min(extentX, width / 2), Math.max(width - extentX, width / 2)), clamp(y, Math.min(extentY, height / 2), Math.max(height - extentY, height / 2)));
  }
}

export function replaceBackground(surface: Canvas, context: Context, options: Options, overlay?: { image: CanvasImageSource; width: number; height: number }) {
  if (options.background === "transparent") return;
  if (options.background === "image" && !overlay) throw new ProcessingError("missing-overlay");
  const { width, height } = surface;
  context.save();
  context.globalCompositeOperation = "destination-over";
  if (overlay) {
    const scale = Math.max(width / overlay.width, height / overlay.height);
    const w = overlay.width * scale, h = overlay.height * scale;
    context.drawImage(overlay.image, (width - w) / 2, (height - h) / 2, w, h);
  } else {
    const color = options.backgroundColor;
    if (options.background === "gradient") {
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, options.gradientColor);
      context.fillStyle = gradient;
    } else context.fillStyle = color;
    context.fillRect(0, 0, width, height);
  }
  context.restore();
}

export function transform(source: Canvas, rotation: number, flipX: boolean, flipY: boolean) {
  if (!rotation && !flipX && !flipY) return source;
  const swapped = rotation % 180 !== 0;
  const width = swapped ? source.height : source.width;
  const height = swapped ? source.width : source.height;
  const { context, surface } = canvas(width, height);
  context.translate(width / 2, height / 2);
  context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  release(source);
  return surface;
}
