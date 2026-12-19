# Third-party licenses

DuxImage packages only public static assets. npm versions are pinned in `package.json` and `package-lock.json`. The build generates a dependency notice inventory at `/third-party-notices.txt` with available upstream license texts.

| Component | License | Source |
| --- | --- | --- |
| Next.js, React, next-intl, Zustand, Motion | MIT | [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react), [next-intl](https://github.com/amannn/next-intl), [Zustand](https://github.com/pmndrs/zustand), [Motion](https://github.com/motiondivision/motion) |
| Tailwind, shadcn/ui component patterns, Radix Slot, clsx, tailwind-merge | MIT | [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [shadcn/ui](https://github.com/shadcn-ui/ui), [Radix](https://github.com/radix-ui/primitives), [clsx](https://github.com/lukeed/clsx), [tailwind-merge](https://github.com/dcastil/tailwind-merge) |
| Class Variance Authority | Apache-2.0 | [CVA](https://github.com/joe-bell/cva) |
| Lucide | ISC with MIT-licensed upstream icons | [Lucide license](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| Geist | SIL Open Font License 1.1 | [Geist Font](https://github.com/vercel/geist-font/blob/main/OFL.txt) |
| ONNX Runtime Web | MIT and bundled third-party notices | [ONNX Runtime](https://github.com/microsoft/onnxruntime) · [Notices](../public/models/ONNX-THIRD-PARTY.txt) |
| jSquash AVIF and OxiPNG | Apache-2.0 wrappers with codec-specific licenses | [jSquash](https://github.com/jamsinclair/jSquash), [libavif](https://github.com/AOMediaCodec/libavif/blob/main/LICENSE), [OxiPNG](https://github.com/shssoichiro/oxipng/blob/master/LICENSE) |
| gifenc, exifr, pdf-lib, JSZip | MIT, with GPL-3.0 as an alternative license for JSZip | [gifenc](https://github.com/mattdesl/gifenc), [exifr](https://github.com/MikeKovarik/exifr), [pdf-lib](https://github.com/Hopding/pdf-lib), [JSZip](https://github.com/Stuk/jszip) |

## U²-Netp model

The bundled 4,575,051-byte artifact derives from the rembg ONNX export of U²-Netp by Xuebin Qin, Zichen Zhang, Chenyang Huang, Masood Dehghan, Osmar Zaiane, and Martin Jagersand. The authors distribute the small model under Apache-2.0. The rembg conversion distribution is MIT. Both texts and the change notice ship with the model. [Upstream model and paper](https://github.com/xuebinqin/U-2-Net) · [Apache-2.0 license](https://github.com/xuebinqin/U-2-Net/blob/master/LICENSE) · [ONNX distribution and checksum](https://huggingface.co/nfa04/u2netp-onnx) · [Original rembg release asset](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx)

The upstream SHA-256 is `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`. StackDux normalizes 33 equivalent pooling attributes for fixed 320 × 320 input. Tensor weights and output shapes are unchanged. All seven outputs were identical to the upstream model in CPU comparisons on the demo image, a seeded random tensor, and a zero tensor. The build verifies the derived SHA-256 `f682da7d57ea59c2208e0b2d4c4b60f393e38a4a8badf83288d54f94e4e9bbea`. [Change notice](../public/models/MODEL-NOTICE.txt) · [Reproducible preparation script](../scripts/prepare-model.py)

The model is hosted on the same origin as the application. ONNX Runtime is packaged from the pinned npm build. Its larger WebGPU WASM is precompressed for the hosting asset limit and decompressed in the browser when needed.
