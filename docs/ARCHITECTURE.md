# DuxImage architecture

The English root and Vietnamese `/vi/` share a route renderer, tool registry, application shell, and workspace. Next.js builds static HTML and route data for both languages. Browser navigation and tool state require no services or credentials.

| Layer | Responsibility |
| --- | --- |
| Route renderer and registry | Generated routes and localized metadata, tool relationships, navigation, and categories |
| Workspace | File collection, option history, previews, progress, cancellation, and downloads |
| Image engine | Validated decode, bounded canvas allocation, transformations, and typed export results |
| Worker | Serial processing and off-main-thread canvas, encoders, and segmentation where the browser supports the required APIs |
| Static assets | Application cache, locally hosted model and runtime, and Cloudflare response headers |

Implementation order: static routes and design system, shared processing tools, AI and specialist exports, then offline support and verification. Ship the same static export that the browser tests exercise.

## Processing lifecycle

The workspace validates the signature and dimensions, then passes the original `File` and settings to a dedicated worker. The worker decodes, transforms, encodes, and returns a typed result or a scoped error. Source previews are downsampled separately. Cancelling a worker task terminates the worker and disposes of its execution context. Object URLs are revoked when the corresponding preview or output leaves the workspace.

The model and provider runtimes load only when background removal runs. The WebGPU provider uses ONNX Runtime’s JSEP build. The build checks the model checksum and compresses the WebGPU WASM to fit the static host’s per-asset limit. The standard WASM provider has a separate, lazy runtime. If a GPU driver stops reporting progress, the worker is restarted with the standard WASM provider.

## Static hosting and caching

The post-build script emits any flat route-segment filenames the Next.js client expects and validates the hosting asset size limit. The service worker caches same-origin GET responses and warms browser-visible assets as users visit tools. Uploaded images and generated results live in workspace memory. IndexedDB contains the cached model only.
