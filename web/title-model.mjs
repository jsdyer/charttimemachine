// Comparisons start from exact titles in the dated index. Punctuation,
// accents, joint billing and full credits survive the grouping.
export function sharedTitles(rows) {
  const byTitle = new Map();
  for (const row of rows) {
    const [id, title, credit] = row;
    const key = title.toLowerCase();
    if (!byTitle.has(key)) byTitle.set(key, {id, title, artists:new Map()});
    const artists = byTitle.get(key).artists;
    if (!artists.has(credit)) artists.set(credit, []);
    artists.get(credit).push(row);
  }
  return [...byTitle.values()].filter(t => t.artists.size > 1)
    .map(({id,title,artists}) => ({
      id, title, records:[...artists].map(([credit, listings]) => ({credit,listings})),
    })).sort((a,b) => a.title.localeCompare(b.title, 'en-CA'));
}

// A replay is an explicitly checked transcription. Do not attach it
// to a different recording on a title match alone.
export function attachReplay(group, replay) {
  if (!group || group.records.length !== replay.tracks.length) return null;
  const tracks = [];
  for (const rec of group.records) {
    const track = replay.tracks.find(t => t.credit === rec.credit);
    if (!track || rec.listings[0][0] !== track.rows.find(r => r[2] === 1)?.[0]) return null;
    tracks.push(track);
  }
  return {tracks, max: Math.max(...tracks.flatMap(t => t.rows.map(r => r[1])))};
}

export function choice(groups, replay, hash) {
  if (!groups.length) return null;
  const params = new URLSearchParams(hash.slice(1));
  const requested = params.get('titles');
  const selected = groups.find(g => g.id === requested);
  const group = selected || groups.find(g => g.id === replay.opening) || groups[0];
  const series = group.id === replay.opening ? attachReplay(group,replay) : null;
  const w = Number(params.get('week'));
  const ok = series && Number.isInteger(w) && w > 0 && w <= series.max;
  return {
    group, series,
    week: ok && selected ? w : series ? Math.min(replay.week, series.max) : null,
    missing: params.has('titles') && (!selected || (params.has('week') && !ok)),
  };
}

export function atWeek(track, week) {
  return track.rows.find(r => r[1] === week) || null;
}
export function titleLink(id, week) {
  return '#titles=' + id + (week ? '&week=' + week : '');
}
export function pairLink(group) {
  return '#date=' + group.records[0].listings[0][0] + '&other=' + group.records.at(-1).listings[0][0];
}

export function caption(group, series, week) {
  if (!series) {
    const [a, b] = [group.records[0],group.records.at(-1)];
    const days = (Date.parse(b.listings[0][0]) - Date.parse(a.listings[0][0]))/86400000;
    return days.toLocaleString('en-CA') + ' days between the first No. 1 listings for ' +
      a.credit + ' and ' + b.credit + '. A title match alone can’t tell us if one was a cover.';
  }
  const finish = series.tracks.map(t => t.rows.find(r => r[2] === 1)[1]);
  const first = Math.min(...finish);
  if (week === 13) return 'Céline Dion finally took the top spot after four chart weeks at No. 2 behind All for Love. Jennifer Rush got there in week 12 and Huey Lewis in week 9.';
  if (week === 12) return 'Jennifer Rush took No. 1 in week 12. Céline Dion spent a fourth chart week at No. 2 behind All for Love.';
  if (week >= first) return 'Huey Lewis got there first in week 9. Jennifer Rush and Céline Dion were still climbing.';
  const ranks = series.tracks.map(t => atWeek(t, week)?.[2]);
  if (ranks.some(n => !n)) return 'A missing chart position stays blank. Move ahead to compare all three.';
  const leader = series.tracks[ranks.indexOf(Math.min(...ranks))];
  if (week === 1) return 'Céline Dion started highest at No. 43. Jennifer Rush had 97 spots to climb. Who made it to No. 1 first?';
  return leader.name + ' had the highest spot in week ' + week + '. Who reached No. 1 first?';
}
