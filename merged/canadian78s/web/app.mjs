import {
  $,
  el,
  box,
  button,
  options,
  read,
  params,
  ready,
  fail,
} from './common.mjs';
import { short, match, speed, randomOther } from './model.mjs';
import { mountDuets } from './duet.mjs';

async function main() {
  const [{ checked, records }, cfg] = await Promise.all([
    read('records'),
    read('settings'),
  ]);
  let id = params.get('id') || cfg.first,
    rows,
    animation;
  const unique = (k) => [...new Set(records.map((r) => String(r[k])))].sort();
  const state = () => ({
    id,
    q: $('q').value,
    year: $('year').value,
    label: $('label').value,
    image: $('image').value,
    rpm: $('rpm').value,
  });
  for (const [key, title] of [
    ['year', 'All years'],
    ['label', 'All labels'],
  ])
    options($(key), [['', title], ...unique(key)], params.get(key));
  $('image').value = params.get('image') === 'yes' ? 'yes' : '';
  $('q').value = params.get('q') || '';
  $('scope').textContent =
    records.length +
    ' selected entries from ' +
    unique('year')[0] +
    ' to ' +
    unique('year').at(-1) +
    '. We checked archive viewer listings on ' +
    checked +
    '. The selection samples different decades and adds familiar Canadian titles. It is incomplete and cannot measure popularity.';
  for (let i = 0; i < 25; i++) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [k, v] of Object.entries({
      cx: 190,
      cy: 180,
      r: 79 + i * 3,
      fill: 'none',
      stroke: '#beaeb6',
      'stroke-opacity': 0.26,
      'stroke-width': 0.75,
    }))
      c.setAttribute(k, v);
    $('grooves').append(c);
  }
  const stopButton = button('Stop spinning', stop);
  stopButton.id = 'deckStop';
  stopButton.hidden = true;
  $('turntable').querySelector('figure').append(stopButton);
  function stop() {
    animation?.cancel();
    animation = null;
    $('spin').textContent = 'Spin the disc above';
    $('spin').setAttribute('aria-pressed', 'false');
    stopButton.hidden = true;
  }
  function pick(next) {
    stop();
    id = next;
    const r = rows.find((r) => r.id === id);
    $('pick').value = id;
    for (const b of $('sleeves').children)
      b.setAttribute('aria-pressed', String(b.dataset.id === id));
    if (!r) return;
    $('edition').textContent = r.year + ' release · ' + r.label;
    $('song').textContent = short(r);
    $('badge').textContent = r.label;
    $('badge').setAttribute('font-size', Math.min(21, 160 / r.label.length));
    $('pressed').textContent = r.year;
    $('credits').replaceChildren(
      ...[
        ['Performer', r.performer],
        ['Composer', r.composer || 'No composer in this listing'],
        ['Catalogue wording', r.title],
      ].map(([k, v]) => box('p', '', el('b', k), v)),
    );
    $('listen').href = r.viewer;
    $('catalog').href = r.catalogue;
    $('catalog').textContent = 'Aurora catalogue · OCLC ' + r.id;
    $('scan').textContent =
      'The archive lists ' +
      (r.image
        ? 'audio and an image.'
        : 'audio. No image was listed when checked.');
  }
  function draw() {
    const s = state();
    rows = records.filter((r) => match(r, s));
    $('count').textContent = rows.length
      ? rows.length + ' of ' + records.length + ' recordings'
      : 'No matching recordings. Clear a filter or try another spelling.';
    $('turntable').hidden = $('speedlab').hidden = !rows.length;
    for (const k of ['prev', 'next', 'shuffle'])
      $(k).disabled = rows.length < 2;
    $('pick').disabled = !rows.length;
    options(
      $('pick'),
      rows.map((r) => [r.id, r.year + ' · ' + short(r) + ' · ' + r.performer]),
      id,
    );
    $('sleeves').replaceChildren(
      ...rows.map((r) => {
        const b = button(short(r), () => {
          pick(r.id);
          $('listen').focus();
          $('turntable').scrollIntoView();
        });
        b.dataset.id = r.id;
        b.append(el('span', r.year + ' · ' + r.label + ' · ' + r.performer));
        return b;
      }),
    );
    pick(rows.some((r) => r.id === id) ? id : rows[0]?.id || '');
  }
  function clear(q = '') {
    for (const k of ['year', 'label', 'image']) $(k).value = '';
    $('q').value = q;
    id = cfg.first;
    draw();
  }
  $('clear').onclick = () => clear();
  for (const q of cfg.examples) $('examples').append(button(q, () => clear(q)));
  $('q').oninput = draw;
  for (const k of ['year', 'label', 'image']) $(k).onchange = draw;
  $('pick').onchange = () => pick($('pick').value);
  for (const [key, d] of [
    ['prev', -1],
    ['next', 1],
  ])
    $(key).onclick = () =>
      pick(
        rows[
          (rows.findIndex((r) => r.id === id) + rows.length + d) % rows.length
        ].id,
      );
  $('shuffle').onclick = () => pick(randomOther(rows, id).id);
  const rpm = $('rpm');
  rpm.value = params.get('rpm') || cfg.rpm;
  if (!rpm.value) rpm.value = cfg.rpm;
  function retune() {
    stop();
    const s = speed(+rpm.value, cfg.reference),
      t = Math.round(s.seconds);
    $('speed').textContent = rpm.selectedOptions[0].text.split(' ')[0];
    $('pitch').textContent =
      'A 440 Hz tone becomes ' +
      s.hz.toFixed(1) +
      ' Hz (' +
      s.shift.toFixed(2) +
      ' semitones). A three-minute side lasts ' +
      Math.floor(t / 60) +
      ' min ' +
      (t % 60) +
      ' s.';
  }
  rpm.onchange = retune;
  retune();
  $('spin').onclick = () => {
    if (animation) {
      stop();
      return;
    }
    animation = $('disc').animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
      { duration: 60000 / +rpm.value, iterations: Infinity },
    );
    $('spin').textContent = 'Stop spinning';
    $('spin').setAttribute('aria-pressed', 'true');
    stopButton.hidden = false;
    $('turntable').scrollIntoView();
    stopButton.focus({ preventScroll: true });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  draw();
  const duetState = mountDuets(records, cfg, checked, (next) => {
    clear('O Canada');
    pick(next);
    $('listen').focus();
    $('turntable').scrollIntoView();
  });
  ready(() => ({ ...state(), ...duetState() }));
  if (params.has('duet') && !params.has('id') && !$('duet').hidden)
    $('duet').scrollIntoView();
}
main().catch(fail);
