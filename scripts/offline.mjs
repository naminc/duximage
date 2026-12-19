import { createHash } from "node:crypto";
import { copyFile, readFile, readdir, stat, writeFile } from "node:fs/promises";

const paths = await readdir("out", { recursive: true });
for (const relative of paths) {
  const name = relative.replaceAll("\\", "/");
  if ((await stat("out/" + name)).size > 25 * 1024 * 1024) throw new Error("Cloudflare Pages size limit exceeded: " + name);
  // Next's client requests flat RSC segment names. Some export versions emit subdirectories.
  const parts = name.split("/");
  const firstSegment = parts.findIndex(part => part.startsWith("__next."));
  if (name.endsWith(".txt") && firstSegment !== -1 && firstSegment < parts.length - 1) {
    const folder = parts.slice(0, firstSegment).join("/");
    const joined = parts.slice(firstSegment).join(".");
    await copyFile("out/" + name, "out/" + (folder ? folder + "/" : "") + joined);
  }
}
const html = await readFile("out/index.html", "utf8");
const offline = await readFile("out/offline.html", "utf8");
const version = createHash("sha256").update(html).update(await readFile("scripts/offline.mjs")).update(await readFile("package-lock.json")).digest("hex").slice(0, 16);
const rootAssets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(match => match[1]);
const core = [...new Set(["/", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/images/iris-original.webp", "/images/iris-cutout.webp", ...rootAssets])];

await writeFile("out/sw.js", `
const version = "duximage-${version}";
const core = ${JSON.stringify(core)};
const offline = ${JSON.stringify(offline)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(core)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("duximage-") && key !== version).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;
  const navigation = request.mode === "navigate";
  const immutable = /^\\/(_next\\/static|runtime|models|images|icons)\\//.test(url.pathname);
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (immutable) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    try {
      const response = await fetch(request);
      if (response.ok && response.status === 200 && !response.redirected) {
        try { await cache.put(request, response.clone()); } catch { /* Storage can be full or disabled. */ }
      }
      return response;
    } catch {
      const hit = await cache.match(request);
      if (hit) return hit;
      if (navigation) return new Response(offline, { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 });
      return Response.error();
    }
  })());
  if (!navigation && (/\\.txt$/.test(url.pathname) || request.headers.get("rsc") === "1") && !url.pathname.startsWith("/_next/")) {
    const path = url.pathname.replace(/\\/(?:__next[^/]+|index)\\.txt$/, "/");
    const document = new URL(path, url.origin).href;
    event.waitUntil((async () => {
      try {
        const cache = await caches.open(version);
        if (await cache.match(document)) return;
        const response = await fetch(document, { headers: { Accept: "text/html" } });
        if (response.ok && response.headers.get("content-type")?.startsWith("text/html")) await cache.put(document, response);
      } catch { /* Offline navigation can fall back to the offline page. */ }
    })());
  }
});
`);
