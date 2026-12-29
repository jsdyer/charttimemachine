import test from 'node:test';
import assert from 'node:assert/strict';
import { speed, match, randomOther } from '../web/model.mjs';
test('additional record, accents and filters', () => {
  let r = {
    id: 'new',
    title: 'Été',
    performer: 'Anna',
    year: 1957,
    label: 'Test',
    audio: true,
  };
  assert(match(r, { q: 'ete anna', year: '1957' }));
  assert(!match(r, { image: 'yes' }));
  assert.equal(randomOther([{ id: 'old', audio: true }, r], 'old'), r);
});
test('rpm changes time inversely', () => {
  assert.deepEqual(speed(78), { hz: 440, seconds: 180, shift: 0 });
  assert.equal(speed(39).shift, -12);
  assert.equal(speed(39).seconds, 360);
});

import { readFileSync } from 'node:fs';
import { duets, short } from '../web/model.mjs';
const data = name => JSON.parse(readFileSync(new URL('../web/data/' + name + '.json', import.meta.url)));
const {records} = data('records');
const pairs = data('settings').duets;
test('paired releases preserve identity, second titles and accents', () => {
  const rounds = duets([...records].reverse(), pairs);
  assert.equal(rounds.length, pairs.length);
  assert.equal(new Set(rounds.map(pair => pair[0].record.id)).size, pairs.length);
  assert.deepEqual(rounds.map(p => p.find(s => s.anthem).record.year).slice(0,3), [1916,1941,1927]);
  assert.match(short(rounds[2][0].record), /forever ; O Canada/);
  assert.match(short(rounds[1][0].record), /^Ô Canada/);
  assert(rounds.flat().every(s => match(s.record, {q:'O Canada'})));
});
test('new selections require both title and credit evidence', () => {
  const [a,b] = pairs[0].map(id => records.find(r => r.id === id));
  const cases = [['other',b.id], ['missing',a.id], [b.id,b.id]];
  const build = fields => duets([...records, {...a,id:'other',...fields}], cases);
  assert.equal(build({}).length, 1);
  assert.equal(build({composer:''}).length, 0);
  assert.equal(build({composer:a.composer + ' · ' + b.composer}).length, 0);
  assert.equal(build({title:b.title}).length, 0);
  assert.equal(duets([a], pairs).length, 0);
});
