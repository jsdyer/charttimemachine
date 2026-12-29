import { $, el, box, link, button, params } from './common.mjs';
import { duets, short } from './model.mjs';

export function mountDuets(records, cfg, checked, inspect) {
  const pairs = duets(records, cfg.duets);
  if (!pairs.length) return () => ({});
  const [key, mode] = (params.get('duet') || '').split('.');
  const saved = pairs.findIndex(pair => pair[0].record.id === key);
  let index = Math.max(0, saved);
  let open = saved >= 0 && mode === 'open';
  const discs = [$('leftDisc'), $('rightDisc')];
  const size = new Set(pairs.flat().map(s => s.record.id)).size;
  $('duet').hidden = false;
  $('selection').textContent = size + ' selected releases · Library and Archives Canada · Listings checked ' + checked;
  function draw() {
    const pair = pairs[index];
    $('round').textContent = 'Pair ' + (index + 1) + ' of ' + pairs.length;
    $('twist').hidden = !open;
    $('uncover').textContent = open ? 'Hide credits' : 'Read both credits';
    $('uncover').setAttribute('aria-expanded', String(open));
    for (const [i, {record: r, anthem}] of pair.entries()) {
      const disc = discs[i];
      const heading = /Ô Canada/i.test(r.title) ? 'Ô Canada' : 'O Canada';
      const title = open ? short(r) : heading + '…';
      const face = box('span', 'shellac', el('span', r.label), el('strong', r.year));
      face.setAttribute('aria-hidden', 'true');
      const performer = r.performer.split(' · ')[0].replace(/,\s*\d{4}.*$/, '');
      disc.replaceChildren(face, box('span', 'sleeveText',
        el('span', title, 'discTitle'), el('span', performer)));
      disc.setAttribute('aria-label', (open ? 'Inspect ' : 'Choose ') + r.year + ' · ' + r.label + ' · ' + title + ' · ' + performer);
      const credit = disc.nextElementSibling;
      credit.hidden = !open;
      credit.replaceChildren();
      if (open) {
        credit.append(
          el('strong', anthem ? 'Calixa Lavallée' : 'J. B. Labelle'),
          el('div', anthem ? 'Anthem music' : 'Music for Cartier’s song'),
          button('Inspect ' + r.year, () => inspect(r.id)),
          link('Archive · ' + r.year, r.viewer),
          link('OCLC ' + r.id, r.catalogue)
        );
      }
      disc.onclick = () => open ? inspect(r.id) : reveal(i);
    }
    $('result').textContent = open ? answer() : 'Pick a release year to turn over both labels.';
    $('nextPair').textContent = index === pairs.length - 1 ? 'Back to pair 1' : 'Next pair →';
    $('nextPair').hidden = pairs.length < 2;
  }
  function answer() {
    const r = pairs[index].find(s => s.anthem).record;
    return r.year + ' credits Calixa Lavallée, who wrote the anthem music in 1880. ' +
      (short(r).includes(';')
        ? 'Look at the order. O Canada comes after The Maple Leaf Forever in this listing.'
        : 'The other record pairs Cartier’s words with music by J. B. Labelle.');
  }
  function reveal(choice) {
    open = true;
    draw();
    if (choice != null) {
      $('result').textContent = (pairs[index][choice].anthem ? 'You found it. ' : 'The other disc has it. ') + answer();
    }
  }
  $('uncover').onclick = () => {
    open = !open;
    draw();
  };
  $('nextPair').onclick = () => {
    index = (index + 1) % pairs.length;
    open = false;
    draw();
    discs[0].focus();
  };
  draw();
  return () => ({duet: pairs[index][0].record.id + (open ? '.open' : '')});
}
