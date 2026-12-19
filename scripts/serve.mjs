import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve("out");
const headersFile = await readFile(resolve(root, "_headers"), "utf8");
const security = Object.fromEntries(headersFile.split(/\r?\n/).slice(1).filter(line => line.startsWith("  ")).slice(0, 5).map(line => {
  const index = line.indexOf(":");
  return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
}));
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".xml": "application/xml",
  ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".woff2": "font/woff2",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp"
};
const port = Number(process.env.PORT ?? 3172);
createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const filename = resolve(root, "." + decodeURIComponent(url.pathname));
    if (filename !== root && !filename.startsWith(root + sep)) { response.writeHead(404).end(); return; }
    const found = await stat(filename).catch(() => undefined);
    if (found?.isDirectory() && !url.pathname.endsWith("/")) {
      response.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
      return;
    }
    const target = found?.isDirectory() ? resolve(filename, "index.html") : filename;
    const file = await stat(target).catch(() => undefined);
    const path = file?.isFile() ? target : resolve(root, "404.html");
    const length = (await stat(path)).size;
    response.writeHead(path === target ? 200 : 404, { ...security, "Content-Type": types[extname(path)] ?? "application/octet-stream", "Content-Length": length, ...(url.pathname === "/sw.js" ? { "Cache-Control": "no-cache" } : {}) });
    if (request.method === "HEAD") response.end();
    else createReadStream(path).pipe(response);
  } catch { response.writeHead(500).end(); }
}).listen(port, "127.0.0.1", () => process.stdout.write("DuxImage static preview http://127.0.0.1:" + port + "\n"));
