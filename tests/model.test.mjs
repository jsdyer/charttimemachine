import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)),
  );
import { lookup, search, archive, artistCharts, artistLinks } from "../web/model.mjs";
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

import { milestones } from "../web/model.mjs";
test("birthday strip preserves chart dates and leaves uncovered ages blank", () => {
  const items = milestones(rows, "1985-07-15", read("settings").milestoneAges);
  assert.deepEqual(items.map(x => x.entry?.[0]), [
    "1985-07-13", "1990-07-14", "1995-07-10", undefined, undefined,
  ]);
  assert.equal(items[0].lag, 2);
  assert.equal(milestones(rows, "1958-08-01", [0, 7])[1].entry[0].slice(0, 4), "1965");
  assert.deepEqual(milestones(rows, "1985-02-29", [0]), []);
  const leap = milestones([["1985-02-28"], ["1985-03-15"]], "1984-02-29", [1])[0];
  assert.equal(leap.lag, 0);
  assert.equal(leap.leap, true);
  assert.equal(leap.spacing, 15);
});

test('Only a complete unique artist credit can open a dated artist chart', () => {
  const chart = (start,end,...titles) => ({start,end,rows:titles.map(title=>({title}))});
  const name = 'A + B & Céline #1';
  const index = artistCharts({
    weeks: [chart('2026-12-07','2026-12-13','Other',name,'X','X')],
    periods:{year:[chart('2025-01-01','2025-12-31',name,'Year only')]},
  });
  const [albums, watch] = artistLinks(name,index);
  assert.equal(new URLSearchParams(new URL(albums.url).hash.slice(8)).get('artist'),name);
  assert.equal(new URLSearchParams(new URL(watch.url).hash.slice(1)).get('credit'),name);
  assert.equal(new URL(watch.url).searchParams.get('week'),'2026-12-07');
  assert.match(watch.text, /#2/);
  assert.equal(new URL(artistLinks('Year only',index)[1].url).searchParams.get('period'),'year');
  for (const label of ['A','X','Celine','A + B & Celine #1']) assert.equal(artistLinks(label,index).length,1);
  assert.equal(artistLinks(name,null).length,1);
});
