import test from "node:test";
import assert from "node:assert/strict";
import { parseEnv, validateEnv } from "../bin/envguard.js";

test("parses comments, export syntax, quotes and values containing equals", () => {
  const parsed = parseEnv('# comment\nexport API_URL=https://example.test\nTOKEN="abc=123"\nNAME=hello # note');
  assert.equal(parsed.values.get("API_URL"), "https://example.test");
  assert.equal(parsed.values.get("TOKEN"), "abc=123");
  assert.equal(parsed.values.get("NAME"), "hello");
  assert.equal(parsed.duplicates.length, 0);
});

test("reports duplicate keys without exposing their values", () => {
  const parsed = parseEnv("TOKEN=first\nTOKEN=second");
  assert.deepEqual(parsed.duplicates.map((x) => x.key), ["TOKEN"]);
});

test("finds missing keys and placeholder values", () => {
  const result = validateEnv("API_KEY=\nDATABASE_URL=\n", "API_KEY=replace_me\n");
  assert.deepEqual(result.missing, ["DATABASE_URL"]);
  assert.deepEqual(result.placeholders, ["API_KEY"]);
});

test("does not flag normal values as placeholders", () => {
  const result = validateEnv("MODE=\nHOST=\n", "MODE=production\nHOST=localhost");
  assert.deepEqual(result.placeholders, []);
  assert.deepEqual(result.missing, []);
});

test("supports an empty actual file", () => {
  const result = validateEnv("A=\nB=\n", "");
  assert.deepEqual(result.missing, ["A", "B"]);
});
