#!/usr/bin/env node
/*
 * Finds every sentence passed to t("...") or t_("...") in src/, writes src/i18n/en.json from them,
 * and lists the sentences that fr.json or rw.json do not translate yet (and the ones they no longer need).
 *
 *   npm run i18n:check          report only, exits with 1 when something is missing
 *   npm run i18n:check -- --fix  also adds the missing sentences to fr.json / rw.json with an empty value
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const i18nDir = join(src, "i18n");

// Marketing and legal pages are not translated yet.
const SKIP = ["pages/Landing.jsx", "pages/PlanSelection.jsx", "pages/legal/"];

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(jsx?|mjs)$/.test(name)) files.push(path);
  }
};
walk(src);

// t("..."), t('...'), t(`...`), t_( ... ) and <Trans i18nKey="..."> with a plain string.
const CALL = /(?:\bt_?\(\s*|\bi18nKey=)(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|`((?:\\.|[^`\\])*)`)/g;
const keys = new Map();
const problems = [];

for (const file of files) {
  const rel = relative(src, file).replace(/\\/g, "/");
  if (SKIP.some((s) => rel.startsWith(s)) || rel.startsWith("i18n/")) continue;
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(CALL)) {
    const raw = m[1] ?? m[2] ?? m[3];
    if (m[3] !== undefined && raw.includes("${")) {
      problems.push(`${rel}: a key cannot contain \${...}; use {{name}} and pass the value: ${raw}`);
      continue;
    }
    const key = raw.replace(/\\(.)/g, (_, c) => ({ n: "\n", t: "\t" })[c] ?? c);
    if (!keys.has(key)) keys.set(key, rel);
  }
}

const sorted = [...keys.keys()].sort((a, b) => a.localeCompare(b));
writeFileSync(join(i18nDir, "en.json"), JSON.stringify(Object.fromEntries(sorted.map((k) => [k, k])), null, 2) + "\n");

const fix = process.argv.includes("--fix");
let missingTotal = 0;
for (const lang of ["fr", "rw"]) {
  const path = join(i18nDir, `${lang}.json`);
  const dict = JSON.parse(readFileSync(path, "utf8"));
  const missing = sorted.filter((k) => !dict[k]);
  const unused = Object.keys(dict).filter((k) => !keys.has(k));
  missingTotal += missing.length;
  console.log(`${lang}.json: ${sorted.length - missing.length}/${sorted.length} translated, ${unused.length} unused`);
  missing.forEach((k) => console.log(`  missing: ${JSON.stringify(k)}  (${keys.get(k)})`));
  unused.forEach((k) => console.log(`  unused:  ${JSON.stringify(k)}`));
  // Placeholders must survive translation.
  for (const k of sorted) {
    if (!dict[k]) continue;
    const want = (k.match(/\{\{\s*\w+\s*\}\}/g) || []).map((s) => s.replace(/\s/g, "")).sort().join();
    const got = (dict[k].match(/\{\{\s*\w+\s*\}\}/g) || []).map((s) => s.replace(/\s/g, "")).sort().join();
    if (want !== got) problems.push(`${lang}.json: placeholders differ for ${JSON.stringify(k)}`);
  }
  if (fix) {
    const next = {};
    for (const k of sorted) next[k] = dict[k] ?? "";
    writeFileSync(path, JSON.stringify(next, null, 2) + "\n");
  }
}

problems.forEach((p) => console.log(`problem: ${p}`));
console.log(`${sorted.length} sentences in en.json`);
process.exit(missingTotal || problems.length ? 1 : 0);
