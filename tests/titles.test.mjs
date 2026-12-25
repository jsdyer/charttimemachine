import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replay } from '../web/power.mjs';
import { atWeek, attachReplay, caption, choice, pairLink, sharedTitles, titleLink } from '../web/title-model.mjs';

const rows = JSON.parse(readFileSync(new URL('../web/data/charts.json', import.meta.url)));
const groups = sharedTitles(rows);
const opening = choice(groups,replay,'');

test('the annual lists yield 14 shared titles across 30 full credits', () => {
  assert.equal(groups.length,14);
  assert.equal(groups.find(g=>g.id==='1968-07-06').records[0].credit,'Merrilee Rush');
  assert.equal(groups.flatMap(g=>g.records).length,30);
  assert.deepEqual(groups.filter(g=>g.records.length === 3).map(g=>g.title),['Cherish','The Power of Love']);
  const extra = sharedTitles([...rows,
    ['2001-01-01','Étoile','A',[]],['2001-01-08','Étoile','A',[]],
    ['2001-01-15','Etoile','B',[]],['2001-01-22','ÉTOILE','A with B',[]],
    ['2001-01-29','Étoile!','C',[]]]);
  assert.equal(extra.length,groups.length+1);
  assert.deepEqual(extra.find(g=>g.title==='Étoile').records.map(r=>[r.credit,r.listings.length]),[['A',2],['A with B',1]]);
});

test('the three replay tracks align on printed weeks and point to distinct matching chart pages', () => {
  const {series,group} = opening;
  assert.equal(group.title,'The Power of Love');
  assert.equal(series.max,13);
  assert.deepEqual(series.tracks.map(t=>t.rows.find(r=>r[2]===1)[1]),[9,12,13]);
  assert.equal(new Set(series.tracks.flatMap(t=>t.rows.map(r=>r[3]))).size,39);
  for (const t of series.tracks) {
    let previous = '';
    for (let i=1; i<=13; i++) {
      const [d,w,rank,id] = atWeek(t,i);
      assert.ok(d>previous && rank>=1 && rank<=100 && w===i);
      previous = d;
      const top = rows.find(r=>r[0]===d);
      assert.ok(top[3].includes(id), d);
      assert.equal(top[2]===t.credit && top[1].toLowerCase()===group.title.toLowerCase(),rank===1,d);
      if (t.credit==='Celine Dion' && rank===2) assert.equal(top[1],'All for Love');
    }
  }
  assert.equal(atWeek(series.tracks[0],14),null);
  assert.equal(attachReplay(groups.find(g=>g.title==='Cherish'),replay),null);
});

test('links replay selected chart weeks, reject unknowns and pass only public listing dates to the deck', () => {
  const {group,series} = opening;
  assert.equal(opening.week,9);
  assert.equal(pairLink(group),'#date=1985-08-24&other=1994-02-21');
  const selected = choice(groups,replay,titleLink(group.id,13));
  assert.equal(selected.week,13);
  assert.match(caption(group,series,13), /four chart weeks/);
  assert.match(caption(group,series,1),/Céline Dion/);
  for (const bad of ['#titles=missing&week=6',titleLink(group.id,14),titleLink(group.id,1.5)]) {
    const view = choice(groups,replay,bad);
    assert.ok(view.missing);
    assert.equal(view.week,9);
  }
  const cher = choice(groups,replay,'#titles=1966-10-03');
  assert.equal(cher.series,null);
  assert.equal(pairLink(cher.group),'#date=1966-10-03&other=1989-10-14');
  assert.match(caption(cher.group,null),/Madonna/);
});
