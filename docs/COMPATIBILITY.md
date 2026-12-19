# Compatibility

DuxImage is designed for browsers with Canvas, Blob URLs, and modern JavaScript. Keep the tool page open until an export is ready. The app reports browser encoder or decoder failures and allows retrying with another format.

| Format | Input | Output | Details |
| --- | --- | --- | --- |
| JPEG | Native raster decode | Native canvas | Transparency is composited over white. |
| PNG | Native raster decode | Native canvas and optional OxiPNG optimization | Lossless encoding of rendered pixels. PNG target mode can miss the requested size without downscaling. |
| WebP | Native raster decode | Canvas WebP encoder | Runtime checks the MIME returned by the encoder. Transparency is preserved. Use the ZIP option if a direct download stalls. |
| AVIF | Native decode with a jSquash WASM fallback | jSquash WASM | Static 8-bit output with transparency. Use the ZIP option if a direct download stalls. |
| BMP | Native raster decode | 24-bit BMP | Transparency is composited over white. |
| GIF | Native raster decode | gifenc | A single frame is exported with up to 256 colors and one-bit transparency. |
| HEIC/HEIF | Native decode when available | Unavailable | Can be read only if the browser and platform expose a compatible decoder. No WebAssembly HEVC codec is bundled. |
| SVG | Rejected | Unavailable | The tools accept validated raster files. |

Animated sources are converted to a still image. Multi-image HEIF and files with unusual container layouts can be rejected by the header guard. Canvas exports redraw the image in sRGB and produce new encoder-level metadata. Original bit depth, embedded color profiles, vectors, and animation are not preserved.

Playwright Firefox on Windows stalled on standalone AVIF and WebP saves. Its ZIP path exercises the same encoders and delivers the original output files. Firefox download behavior can also depend on its file-type settings. [Mozilla’s file-type download settings](https://support.mozilla.org/en-US/kb/change-firefox-behavior-when-open-file)

| Feature | Runtime behavior |
| --- | --- |
| Background removal | U²-Netp downloads only when invoked. Hardware WebGPU is attempted when available. Software adapters, initialization failures, and stalled inference use WASM. Fine boundaries, small subjects, and busy backgrounds can affect mask quality. |
| Metadata inspection | EXIF and other source fields are shown when the parser recognizes them. The clean export is re-encoded from pixels and may have container or encoder metadata. |
| Offline processing | On a secure origin, the service worker caches the shell, visited routes, and runtime dependencies as they are used. Use the intended tool once while online to cache all resources it needs. The first AI run also caches the model when browser storage is available. Clearing site data removes these caches. |
| Memory bounds | 32 MiB per input, 24 megapixels and 8,192 pixels per edge, and up to 24 files or 160 MiB per batch. Mobile devices may have lower practical limits. PDF input is resampled to at most 2,800 pixels on its longest edge. |
| Worker fallback | Browsers with Worker, OffscreenCanvas, and ImageBitmap support can keep processing off the UI thread. Where eligible APIs are absent, some tools fall back to page processing. A synchronous fallback can take time to finish after cancellation. |
| Clipboard | Native paste works when the browser provides an image file. Color copying requires the browser’s Clipboard API permission and a secure context. |

## Verification scope

The release checks use Playwright Chromium, Firefox, and WebKit on Windows, plus a Chromium mobile viewport with touch emulation. Automated offline and representative 6-megapixel performance checks use Chromium. Hardware WebGPU background removal also completed in Chrome on the Intel Gen 9 adapter on the Windows test machine with hardware test launch flags. Native Safari and physical mobile devices need their own verification.

## Follow-up improvements

Add verified native Safari and iOS device coverage, more HEIF and AVIF sample profiles, recovery for per-file errors in a batch, and a higher-detail model only if its license, size and device memory cost are suitable.
