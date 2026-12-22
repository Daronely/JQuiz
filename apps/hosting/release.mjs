import { build } from "esbuild";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  readdirSync,
} from "node:fs";
import { join } from "node:path";

const root = "apps/web/out";
const prefix = process.env.NEXT_PUBLIC_JQUIZ_ROOT;
if (!/^\/releases\/[a-f0-9]{16}$/.test(prefix))
  throw Error("Invalid release path");
const folder = root + prefix;
mkdirSync(folder, { recursive: true });
for (const name of ["_next", "academy"])
  renameSync(join(root, name), join(folder, name));
writeFileSync(
  join(root, "releases/.htaccess"),
  `<IfModule mod_headers.c>
Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`,
);

// Next handles the JS loader and imported fonts via assetPrefix. Give public
// backgrounds a release path too, including those in lazy-loaded stylesheets.
const cssDir = join(folder, "_next/static/css");
for (const file of readdirSync(cssDir)) {
  if (!file.endsWith(".css")) continue;
  const path = join(cssDir, file);
  const css = readFileSync(path, "utf8").replace(
    /url\((["']?)\/(academy|_next)\//g,
    "url($1" + prefix + "/$2/",
  );
  writeFileSync(path, css);
}
await build({
  entryPoints: { compatible: "apps/web/compatible.tsx" },
  outdir: folder,
  bundle: true,
  splitting: true,
  format: "esm",
  chunkNames: "parts/[hash]",
  target: ["es2018"],
  jsx: "automatic",
  charset: "utf8",
  minify: true,
  legalComments: "external",
  loader: { ".css": "empty" },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_JQUIZ_ROOT": JSON.stringify(prefix),
  },
});

const page = readFileSync(join(root, "index.html"), "utf8");
const bootstrap = page.match(
  /<script id="jq-start"[^>]*>[\s\S]*?<\/script>/,
)?.[0];
const notice = page.match(/<div class="boot-notice"[^>]*>[\s\S]*?<\/div>/)?.[0];
const styles = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(
  (m) => m[1],
);
if (
  !bootstrap ||
  !notice ||
  !styles.length ||
  styles.some((s) => !s.startsWith(prefix + "/")) ||
  page.includes('"/_next/') ||
  page.includes('"/academy/')
)
  throw Error("Check release paths and loader markup");
const css = [
  "node_modules/dialog-polyfill/dist/dialog-polyfill.css",
  "apps/web/compatible.css",
  ...styles.map((s) => root + s),
]
  .map((p) => readFileSync(p, "utf8"))
  .join("\n");
writeFileSync(join(folder, "compatible.css"), css);
writeFileSync(
  join(root, "compatible.html"),
  `<!doctype html>
<html class="dark" lang="fa" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="jq-compatible" content="1">
<title>JQuiz • Your Exam, Your Rules.</title>
${bootstrap}
<link rel="icon" href="${prefix}/academy/owl.webp">
<link rel="stylesheet" href="${prefix}/compatible.css">
<script type="module" src="${prefix}/compatible.js"></script>
</head><body>${notice}<div id="jq-root"></div></body></html>`,
);
console.log("JQuiz release", prefix);
