# DuxImage

[![Version](https://img.shields.io/github/package-json/v/naminc/duximage?branch=main&style=flat-square&label=Version&logo=git&logoColor=white&color=7040dc)](package.json)
[![Validate](https://img.shields.io/github/actions/workflow/status/naminc/duximage/ci.yml?branch=main&style=flat-square&label=Validate&logo=github&logoColor=white)](https://github.com/naminc/duximage/actions/workflows/ci.yml)
[![Node.js ≥22.12](https://img.shields.io/badge/Node.js-%E2%89%A522.12-43853d?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![Website built with Next.js 16](https://img.shields.io/badge/Website-Next.js%2016-111111?style=flat-square&logo=nextdotjs&logoColor=white)](https://image.stackdux.com)
[![MIT License](https://img.shields.io/github/license/naminc/duximage?style=flat-square&label=License&color=7040dc)](LICENSE)

DuxImage is StackDux’s free browser-based image toolkit for [image.stackdux.com](https://image.stackdux.com). It has no accounts, ads, subscriptions, or image-processing APIs. Selected files and exported images stay on the device.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. To preview the deployable export and exercise its service worker and production security headers, run `npm run build` and `npm start`, then open http://127.0.0.1:3172.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

## Deploy to Cloudflare Pages

1. Connect the repository to a Cloudflare Pages project and use a Node.js 22 build environment.
2. Set the build command to `npm run build` and the output directory to `out`.
3. Add `image.stackdux.com` in **Custom domains** and follow the Pages DNS instructions.
4. Verify the production domain’s sitemap, localized canonical links, response headers, and tool exports. For direct upload, run `npx wrangler pages deploy out --project-name <project>` after building.

Pages serves static files and the copied `_headers` rules. No Functions, storage service, API keys, or environment secrets are required. Change the site origin in `src/i18n/config.ts` before publishing a permanent fork on another domain. [Cloudflare Pages static export guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) · [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)

## Project documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Compatibility and limits](docs/COMPATIBILITY.md)
- [Third-party licenses and model provenance](docs/LICENSES.md)
- [Demo artwork provenance](docs/ARTWORK.md)

Made with care by StackDux.

Built by [naminc](https://naminc.dev).
