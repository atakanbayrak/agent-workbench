// Fails when locales/*.json don't have exactly the same keys as locales/tr.json (the source of truth).
import { readdirSync, readFileSync } from "node:fs";

const flatten = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? flatten(v, `${p}${k}.`) : [`${p}${k}`]));
const load = (f) => JSON.parse(readFileSync(new URL(`../locales/${f}`, import.meta.url), "utf8"));

const base = new Set(flatten(load("tr.json")));
let failed = false;
for (const file of readdirSync(new URL("../locales/", import.meta.url)).filter((f) => f.endsWith(".json") && f !== "tr.json")) {
  const keys = new Set(flatten(load(file)));
  const missing = [...base].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !base.has(k));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`${file}: missing ${missing.length} [${missing.join(", ")}], extra ${extra.length} [${extra.join(", ")}]`);
  } else console.log(`${file}: ${keys.size} keys, matches tr.json`);
}
process.exit(failed ? 1 : 0);
