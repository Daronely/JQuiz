import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "apps/web/out/";
const html = readFileSync(root + "index.html", "utf8");
const hashes = Array.from(
  html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),
  (m) => m[1],
)
  .filter(Boolean)
  .map(
    (s) => "'sha256-" + createHash("sha256").update(s).digest("base64") + "'",
  );
if (!hashes.length) throw Error("Missing Next inline scripts");
const file = root + ".htaccess";
writeFileSync(
  file,
  readFileSync(file, "utf8").replace(
    "script-src 'self' 'unsafe-inline'",
    "script-src 'self' " + hashes.join(" "),
  ),
);
