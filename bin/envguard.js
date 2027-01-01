#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function parseEnv(source) {
  const values = new Map();
  const duplicates = [];
  for (const [index, rawLine] of source.split(/\r?\n/).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    else value = value.replace(/\s+#.*$/, "").trim();
    if (values.has(key)) duplicates.push({ key, line: index + 1 });
    values.set(key, value);
  }
  return { values, duplicates };
}

export function validateEnv(exampleText, actualText) {
  const example = parseEnv(exampleText);
  const actual = parseEnv(actualText);
  const missing = [...example.values.keys()].filter((key) => !actual.values.has(key));
  const placeholders = [...actual.values.entries()]
    .filter(([, value]) => /^(?:changeme|change_me|your[_ -].*|replace[_ -].*|xxx+|todo|placeholder|<.*>)$/i.test(value.trim()))
    .map(([key]) => key);
  return {
    expectedCount: example.values.size,
    actualCount: actual.values.size,
    missing,
    duplicateExample: example.duplicates.map((item) => item.key),
    duplicateActual: actual.duplicates.map((item) => item.key),
    placeholders
  };
}

function isTracked(directory, filename) {
  const result = spawnSync("git", ["ls-files", "--error-unmatch", filename], { cwd: directory, encoding: "utf8" });
  return result.status === 0;
}

export function run(directory = process.cwd()) {
  const root = resolve(directory);
  const examplePath = join(root, ".env.example");
  const envPath = join(root, ".env");
  if (!existsSync(examplePath)) {
    console.error("EnvGuard: .env.example was not found. Add a template containing variable names only.");
    return 2;
  }
  const exampleText = readFileSync(examplePath, "utf8");
  const actualText = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const report = validateEnv(exampleText, actualText);
  let failed = false;
  const show = (label, items) => {
    if (!items.length) return;
    failed = true;
    console.log(`✗ ${label}: ${items.join(", ")}`);
  };
  console.log("EnvGuard configuration report");
  console.log(`Expected variables: ${report.expectedCount}`);
  console.log(`Found variables:    ${report.actualCount}`);
  show("Missing variables", report.missing);
  show("Duplicate keys in .env.example", report.duplicateExample);
  show("Duplicate keys in .env", report.duplicateActual);
  show("Placeholder values", report.placeholders);
  if (existsSync(envPath) && isTracked(root, ".env")) {
    failed = true;
    console.log("✗ .env is tracked by Git. Remove it from tracking and keep it in .gitignore.");
  }
  if (!existsSync(envPath)) console.log("! .env not found; checked template completeness only.");
  if (!failed) console.log("✓ Configuration checks passed.");
  console.log("Secret values are never included in this report.");
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log("EnvGuard - check your project's .env configuration");
    console.log("");
    console.log("Usage:");
    console.log("  envguard");
    console.log("  envguard --dir <project-directory>");
    console.log("");
    console.log("Checks missing variables, duplicate keys, placeholder values,");
    console.log("and whether .env is tracked by Git. Secret values are not printed.");
    process.exit(0);
  }
  const dirIndex = args.indexOf("--dir");
  const directory = dirIndex >= 0 ? args[dirIndex + 1] : process.cwd();
  if (args.length && (dirIndex < 0 || !directory || args.length !== 2)) {
    console.error("Usage: envguard [--dir <project-directory>]");
    process.exit(2);
  }
  process.exit(run(directory));
}
