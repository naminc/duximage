declare module "gifenc" {
  type QuantizeOptions = { format?: "rgba4444"; oneBitAlpha?: boolean; clearAlphaThreshold?: number };
  export function quantize(data: Uint8ClampedArray, colors: number, options?: QuantizeOptions): number[][];
  export function applyPalette(data: Uint8ClampedArray, palette: number[][], format?: "rgba4444"): Uint8Array<ArrayBuffer>;
  export function GIFEncoder(): {
    writeFrame(data: Uint8Array, width: number, height: number, options: { palette: number[][]; transparent?: boolean; transparentIndex?: number }): void;
    finish(): void;
    bytes(): Uint8Array<ArrayBuffer>;
  };
}
