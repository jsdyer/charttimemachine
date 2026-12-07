import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)),
  );
import { lookup, search, archive } from "../web/model.mjs";
const rows = read("charts");
test("dated credits and exact archive IDs", () => {
  for (const [i, [d, s, a, ids]] of rows.entries()) {
    assert.ok(s && a && ids.every(Number.isSafeInteger));
    assert.equal(lookup(rows, d), i);
    if (i) assert.ok(rows[i - 1][0] < d);
  }
  assert.equal(lookup(rows, "1964-01-01"), -1);
  assert.equal(lookup(rows, "2000-11-07"), -1);
  assert.equal(lookup(rows, "1985-02-29"), -1);
  const r = rows[lookup(rows, "1985-07-15")];
  assert.equal(r[1], "Never Surrender");
  assert.match(archive(r[3][0]), /IdNumber=506&/);
});
test("new credits and accent insensitive search", () => {
  const ext = [...rows, ["2000-11-07", "Extra", "Étoile", []]];
  assert.equal(lookup(ext, "2000-11-07"), rows.length);
  assert.equal(search(ext, "etoile extra").length, 1);
});
