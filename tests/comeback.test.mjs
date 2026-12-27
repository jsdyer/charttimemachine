import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { comebackChoice, comebackLink, comebacks, difference, guesses } from "../web/comeback-model.mjs";

const read = name => JSON.parse(readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)));
const cfg = read("settings"), rows = read("charts");
const items = comebacks(rows, cfg.comebackMinimumYears);

test("the Canadian RPM index measures consecutive dates for an exact credit", () => {
  assert.equal(items.length, 77);
  assert.deepEqual(items.slice(0, 3).map(r => [r.artist, r.days]),
    [["Cher", 9263], ["Eric Clapton", 6419], ["George Harrison", 6209]]);
  const opener = comebackChoice(items, "", cfg.comebackOpening);
  assert.equal(opener.reveal, false);
  assert.equal(opener.item.id, "harrison");
  assert.deepEqual(opener.item.start, ["1971-01-16", "Isn't It a Pity", "George Harrison", [2376]]);
  assert.deepEqual(opener.item.end, ["1988-01-16", "Got My Mind Set on You", "George Harrison", [768]]);
  assert.deepEqual(guesses(opener.item), [7, 17, 27]);
  assert.equal(opener.item.extra, 0);
  assert.equal(opener.item.years, 17);
  for (const item of items) {
    const between = rows.filter(([day]) => day > item.start[0] && day < item.end[0]);
    assert.ok(between.every(r => r[2] !== item.artist));
    assert.equal(new Set(guesses(item)).size, 3);
    assert.ok(guesses(item).includes(item.years));
    assert.equal(comebackChoice(items, comebackLink(item.id, true)).item, item);
  }
});

test("date links stay stable and missing rounds do not reveal an unrelated result", () => {
  assert.equal(comebackLink("harrison", false), "#comeback=harrison&view=play");
  const answer = comebackLink("harrison", true);
  assert.equal(comebackChoice(items, answer).reveal, true);
  const unknown = comebackChoice(items.slice(3), answer);
  assert.equal(unknown.missing, true);
  assert.equal(unknown.reveal, false);
  assert.equal(comebackChoice(items, "#comeback=harrison&view=bogus").reveal, false);
});

test("new credits need no preset, duets stay separate and repeat weeks reset the timer", () => {
  const newRows = [
    ["1970-01-02", "Song", "A"],
    ["1970-01-09", "Song", "A"],
    ["1971-05-21", "Duet", "A and B"],
    ["1972-01-07", "Song 2", "A"],
    ["1974-05-03", "Song 3", "A"],
    ["1984-06-01", "Song 3", "A"],
    ["1986-06-01", "Song 4", "A"],
  ];
  const [item] = comebacks(newRows, 2);
  assert.equal(item.start[0], "1972-01-07");
  assert.equal(item.end[0], "1974-05-03");
  assert.equal(comebacks(newRows.slice(0, 4), 2).length, 0);
  assert.equal(comebacks(newRows.slice(0, 4), 1)[0].start[0], "1970-01-09");
  assert.deepEqual(difference("1984-02-29", "1985-02-28"), { years: 1, days: 365, extra: 0 });
  assert.deepEqual(difference("1984-02-29", "1988-02-28"), { years: 3, days: 1460, extra: 365 });
});
