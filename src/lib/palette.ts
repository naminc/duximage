import type { Color, Options } from "./contracts";

export function dominantColors(data: Uint8ClampedArray, count: number): Color[] {
  const bins = new Map<number, { sums: Color; weight: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? { sums: [0, 0, 0], weight: 0 };
    bin.sums[0] += r; bin.sums[1] += g; bin.sums[2] += b; bin.weight++;
    bins.set(key, bin);
  }
  const ordered = [...bins.values()].sort((a, b) => b.weight - a.weight);
  const chosen: Color[] = [];
  const distance = (a: Color, b: Color) => a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0);
  for (const minimum of [46, 25, 1]) {
    for (const bin of ordered) {
      const candidate = bin.sums.map(value => Math.round(value / bin.weight)) as Color;
      if (chosen.every(color => distance(candidate, color) >= minimum ** 2)) chosen.push(candidate);
      if (chosen.length >= count) return chosen;
    }
  }
  return chosen;
}

export function colorValue(color: Color, space: Options["colorSpace"]) {
  if (space === "HEX") return "#" + color.map(value => value.toString(16).padStart(2, "0")).join("").toUpperCase();
  if (space === "RGB") return "rgb(" + color.join(", ") + ")";
  const [r, g, b] = color.map(value => value / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min, lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  const hue = delta === 0 ? 0 : max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return "hsl(" + Math.round((hue * 60 + 360) % 360) % 360 + ", " + Math.round(saturation * 100) + "%, " + Math.round(lightness * 100) + "%)";
}

export function paletteFile(colors: Color[], space: Options["colorSpace"], kind: "css" | "json") {
  const values = colors.map(color => colorValue(color, space));
  return kind === "css" ? ":root {\n" + values.map((value, index) => "  --color-" + (index + 1) + ": " + value + ";").join("\n") + "\n}\n" : JSON.stringify({ space, colors: values }, null, 2) + "\n";
}
