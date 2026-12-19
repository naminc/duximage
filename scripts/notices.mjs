import { readFile, readdir, writeFile } from "node:fs/promises";

const pkg = JSON.parse(await readFile("package.json", "utf8"));
const listed = [
  ...Object.keys(pkg.dependencies),
  "@formatjs/intl-localematcher", "@floating-ui/react-dom", "@swc/helpers", "axe-core",
  "fflate", "lie", "pako", "scheduler", "use-sync-external-store", "wasm-feature-detect"
];
const sections = ["DuxImage browser dependency notices", "U²-Netp, rembg and ONNX Runtime texts are available under /models/."];
for (const name of [...new Set(listed)].sort()) {
  const directory = "node_modules/" + name;
  const metadata = await readFile(directory + "/package.json", "utf8").then(JSON.parse).catch(() => undefined);
  if (!metadata) continue;
  const listing = await readdir(directory);
  const notices = listing.filter(file => /^(licen[cs]e|notice|copying|ofl)(\.\w+)?$/i.test(file));
  const texts = await Promise.all(notices.map(file => readFile(directory + "/" + file, "utf8").catch(() => "")));
  sections.push(name + " " + metadata.version + " — " + (metadata.license ?? "see upstream license") + "\n" + texts.join("\n\n"));
}
await writeFile("public/third-party-notices.txt", sections.join("\n\n" + "=".repeat(64) + "\n\n") + "\n");
