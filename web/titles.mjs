import { $, box, el, link, options } from './common.mjs';
import { archive, date, list } from './model.mjs';
import { replay } from './power.mjs';
import { atWeek, caption, choice, pairLink, sharedTitles, titleLink } from './title-model.mjs';

function sleeve(record, track, week) {
  const [d,,,ids] = record.listings[0];
  const current = track && atWeek(track, week);
  const rank = track ? current?.[2] : 1;
  const credit = record.credit === 'Celine Dion' ? 'Céline Dion' : record.credit;
  const stamp = el('strong',rank ? '#' + rank : '–','tw-rank');
  const info = box('div','tw-info',el('h3',credit));
  const node = box('article','tw-sleeve',stamp,info);
  if (track && !current) info.append('No reading');
  else {
    const day = current?.[0] || d;
    const id = current?.[3] || ids[0];
    const a = link(date(day), id ? archive(id) : list(day));
    a.setAttribute('aria-label', credit + ', ' + date(day) + (id ? ', RPM archive' : ', annual list'));
    info.append(a);
  }
  if (track) {
    const bars = el('div',null,'tw-bars');
    bars.setAttribute('aria-hidden','true');
    for (const [,w,n] of track.rows) {
      const bar = el('span',null,w === week ? 'tw-now' : w > week ? 'tw-later' : '');
      bar.style.height = (101 - n) + '%';
      bars.append(bar);
    }
    node.append(bars);
  } else {
    const n = record.listings.length;
    info.append(el('div',n + ' listing' + (n === 1 ? '' : 's') + ' at No. 1'));
  }
  return node;
}

function proof(group, groups) {
  $('titles-method').textContent = 'The index has ' + groups.length +
    ' titles that reached No. 1 under more than one artist credit. We ignore capital letters in titles and keep full credits together. These are the No. 1 dates in the annual lists. Each RPM link matches a date, which alone doesn’t verify a credit.';
  $('titles-sources').replaceChildren(...group.records.map(r => {
    const dates = el('ul');
    for (const [d,,,ids] of r.listings) {
      const item = box('li','',link(date(d),list(d)));
      for (const id of ids) item.append(' · ',link('RPM ' + id,archive(id)));
      dates.append(item);
    }
    return box('div','',el('h3',r.credit),dates);
  }));
}

function table(series) {
  const node = el('table');
  const header = box('tr','',el('th','Week'),...series.tracks.map(t => el('th', t.name)));
  const body = el('tbody');
  node.append(el('caption','Chart positions · Open any rank for its RPM issue'), box('thead','',header),body);
  for (let w = 1; w <= series.max; w++) {
    const row = box('tr','',el('th',w));
    for (const track of series.tracks) {
      const cell = el('td');
      const rank = atWeek(track,w);
      if (rank) {
        const [d,,n,id] = rank;
        const a = link('#' + n,archive(id));
        a.title = track.name + ' · ' + date(d) + ' · No. ' + n;
        a.setAttribute('aria-label',a.title);
        cell.append(a);
      } else cell.textContent = '–';
      row.append(cell);
    }
    body.append(row);
  }
  $('titles-table').replaceChildren(node);
}

export function mountTitles(rows,loadPair) {
  const groups = sharedTitles(rows);
  if (!groups.length) {
    $('titles-open').hidden = true;
    return;
  }
  const pick = $('titles-pick');
  options(pick,groups.map(g => [g.id,g.title]));
  const range = $('titles-week');
  $('titles-count').textContent = 'Explore ' + groups.length + ' shared titles';
  let current;
  function show(hash,update = true) {
    const {group,series,week,missing} = choice(groups,replay,hash);
    const url = titleLink(group.id,week);
    if (update) history.replaceState(null,'',url);
    if (current !== group) {
      current = group;
      pick.value = group.id;
      $('titles-name').textContent = group.title;
      $('titles-question').textContent = series
        ? 'Who hit No. 1 fastest? Slide through the first 13 weeks of each run.'
        : 'One title, different artists. When did each first reach No. 1?';
      $('titles-feature').hidden = group.id === replay.opening;
      $('titles-cherish').hidden = group.id === '1966-10-03';
      $('titles-pair').href = pairLink(group);
      $('titles-pair').textContent = group.records.length > 2 ? 'Compare first and last artists' : 'Compare both artists';
      for (const id of ['titles-climb','titles-composition','titles-rail']) $(id).hidden = !series;
      proof(group,groups);
      if (series) table(series);
      else $('titles-table').replaceChildren();
    }
    $('titles-share').href = url;
    $('titles-missing').hidden = !missing;
    $('titles-twist').hidden = !series || week !== 13;
    $('titles-tracks').replaceChildren(...group.records.map((r,i)=>sleeve(r,series?.tracks[i],week)));
    if (series) {
      range.max = series.max;
      range.value = week;
      $('titles-where').textContent = 'Week ' + week + ' of ' + series.max;
      $('titles-last').textContent = 'Week ' + series.max;
      for (const [i,row] of $('titles-table').querySelectorAll('tbody tr').entries())
        row.classList.toggle('tw-selected',i === week - 1);
    }
    $('titles-answer').textContent = caption(group,series,week);
    $('titles').hidden = false;
  }
  function visit() {
    if (new URLSearchParams(location.hash.slice(1)).has('titles')) {
      show(location.hash,false);
      $('titles-name').focus({preventScroll:true});
      $('titles').scrollIntoView();
    }
  }
  show('',false);
  visit();
  window.addEventListener('hashchange',visit);
  $('titles-open').onclick = () => {
    if (location.hash === $('titles-open').hash) visit();
  };
  pick.onchange = () => show(titleLink(pick.value));
  $('titles-next').onclick = () => show(titleLink(groups[(groups.indexOf(current)+1)%groups.length].id));
  $('titles-feature').onclick = () => show(titleLink(replay.opening));
  $('titles-cherish').onclick = () => show(titleLink('1966-10-03'));
  range.oninput = () => show(titleLink(current.id,range.value));
  $('titles-first').onclick = () => show(titleLink(current.id,1));
  $('titles-last').onclick = () => show(titleLink(current.id,range.max));
  $('titles-pair').onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null,'',pairLink(current));
    loadPair();
    $('deck').focus({preventScroll:true});
    $('deck').scrollIntoView();
  };
}
