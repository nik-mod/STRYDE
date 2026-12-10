import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(resolve(root, "storefront/package.json"));
const { build } = require("esbuild");
await mkdir(resolve(root, "storefront/public/assets"), { recursive: true });
await cp(
  resolve(root, "design/assets"),
  resolve(root, "storefront/public/assets"),
  { recursive: true },
);
const markup = resolve(root, "design/markup");
const home = resolve(markup, "home.html");
await cp(markup, resolve(root, "storefront/design"), {
  recursive: true,
  filter: (source) => source !== home,
});
// Both MP4s and their posters can change independently after a film edit.
// Version the actual bytes shipped to localhost and production on every build.
let homeHtml = await readFile(home, "utf8");
const filmPaths = new Set(homeHtml.match(/\/assets\/look-closer[\w-]*\.(?:mp4|webp)/g));
for (const path of filmPaths) {
  const bytes = await readFile(resolve(root, "storefront/public", path.slice(1)));
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
  homeHtml = homeHtml.replaceAll(path + '"', path + "?v=" + digest + '"');
}
await writeFile(resolve(root, "storefront/design/home.html"), homeHtml);
await build({
  entryPoints: { experience: resolve(root, "design/motion/theme.mjs") },
  outdir: resolve(root, "storefront/public/motion"),
  bundle: true,
  splitting: true,
  format: "esm",
  target: ["es2022"],
  minify: true,
  chunkNames: "[name]-[hash]",
  nodePaths: [resolve(root, "storefront/node_modules")],
  legalComments: "eof",
});
console.log("Preserved STRYDE assets and cinematic controllers built.");
