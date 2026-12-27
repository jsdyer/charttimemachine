import { $, box, button, el, link, num, options } from "./common.mjs";
import { archive, date, list } from "./model.mjs";
import { comebackChoice, comebackLink, comebacks, guesses } from "./comeback-model.mjs";

function ticket([d, title, , ids], hide, reveal) {
  const year = hide ? "????" : d.slice(0, 4);
  const month = new Date(d).toLocaleString("en-CA", { month: "short", timeZone: "UTC" });
  const calendar = box("div", "back-calendar", el("b", month), el("strong", +d.slice(8)), el("span", year));
  const record = el("i", "№ 1", "back-vinyl");
  record.setAttribute("aria-hidden", "true");
  const panel = box("article", "back-ticket", record, calendar, el("h3", title));
  if (reveal) {
    const a = link(ids.length ? "RPM chart" : "Annual list", ids.length ? archive(ids[0]) : list(d));
    a.setAttribute("aria-label", a.textContent + " · " + date(d));
    panel.append(a);
  }
  return panel;
}

function evidence([d, title, , ids]) {
  const line = box("p", "", el("strong", title), " · ", link(date(d), list(d)));
  for (const id of ids) line.append(" · ", link("RPM " + id, archive(id)));
  if (!ids.length) line.append(" · No exact archive match");
  return line;
}

const years = n => n + (n === 1 ? " year" : " years");
const days = n => num(n) + (n === 1 ? " day" : " days");

function bars(items, selected) {
  const group = items.slice(0, 2);
  group.push(group.includes(selected) ? items[2] : selected);
  return group.filter(Boolean).map(item => {
    const label = box("div", "", el("b", item.artist), el("span", days(item.days)));
    const bar = el("i");
    bar.style.width = item.days / items[0].days * 100 + "%";
    const row = box(item === selected ? "div" : "a", "back-bar", label, bar);
    if (item !== selected) row.href = comebackLink(item.id, true);
    else row.setAttribute("aria-current", "true");
    return row;
  });
}

export function mountComeback(rows, cfg, loadPair) {
  const items = comebacks(rows, cfg.comebackMinimumYears);
  if (!items.length) return;
  const artists = [...items].sort((a, b) => a.artist.localeCompare(b.artist, "en-CA"));
  const select = $("back-select");
  options(select, [["", "Pick artist"], ...artists.map(item => [item.id, item.artist])]);
  select.options[0].disabled = true;
  $("back-method").textContent = "Each bar measures days between two consecutive Canadian No. 1 dates with the exact same artist credit and different songs. We keep the longest gap of at least " +
    years(cfg.comebackMinimumYears) + " per credit in the 1964–2000 index. Other spellings and joint credits count separately. Whole years end on the anniversary. The dates link to annual lists. RPM records match dates and may include combined issues.";
  function show({ item, reveal, missing }, guess) {
    const { artist, start, end, extra, id } = item;
    select.value = "";
    $("back-name").textContent = artist;
    $("back-missing").hidden = !missing;
    $("back-copied").textContent = "";
    $("back-copy").textContent = reveal ? "Copy answer link" : "Copy quiz link";
    $("back-ask").textContent = reveal
      ? "Time between these Canadian No. 1s"
      : "How many " + (extra ? "full " : "") + "years between these Canadian No. 1s?";
    $("back-records").replaceChildren(ticket(start, false, reveal), ticket(end, !reveal, reveal));
    $("back-picks").hidden = reveal;
    $("back-answer").hidden = $("back-proof").hidden = $("back-again").hidden = !reveal;
    $("back-proof").open = false;

    function change(next, answer = false, choice) {
      history.replaceState(null, "", comebackLink(next.id, answer));
      show({ item: next, reveal: answer }, choice);
      $(answer ? "back-result" : "back-name").focus({ preventScroll: true });
      $("comeback").scrollIntoView({ block: "nearest" });
    }
    const choices = guesses(item, cfg.comebackMinimumYears);
    $("back-picks").replaceChildren(...choices.map(n => button(years(n), () => change(item, true, n))));
    if (reveal) {
      const gap = years(item.years) + (extra ? ", " + days(extra) : " to the day");
      const rank = 1 + items.filter(r => r.days > item.days).length;
      const outcome = guess === undefined ? "" : guess === item.years ? "Correct! " : "You picked " + years(guess) + ". ";
      $("back-result").replaceChildren(el("strong", gap), el("span", outcome + "Gap length · #" + rank + " of " + items.length + " artists"));
      $("back-bars").replaceChildren(...bars(items, item));
      $("back-compare").href = "#date=" + start[0] + "&other=" + end[0];
      $("back-links").replaceChildren(evidence(start), evidence(end));
    }
    $("back-next").onclick = () => change(artists[(artists.indexOf(item) + 1) % artists.length]);
    select.onchange = () => change(artists.find(r => r.id === select.value));
    $("back-again").onclick = () => change(item);
    $("back-copy").onclick = async () => {
      const url = new URL(comebackLink(id, reveal), location.href);
      try {
        await navigator.clipboard.writeText(url.href);
        $("back-copied").textContent = "Link copied.";
      } catch {
        $("back-copied").replaceChildren(link("Open link to copy", url.href));
      }
    };
    $("comeback").hidden = false;
  }
  $("back-compare").onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, "", $("back-compare").hash);
    loadPair();
    $("deck").focus({ preventScroll: true });
    $("deck").scrollIntoView();
  };
  function visit() {
    const values = new URLSearchParams(location.hash.slice(1));
    if (values.has("comeback")) {
      show(comebackChoice(items, location.hash, cfg.comebackOpening));
      if (document.activeElement !== document.body) $("back-name").focus({ preventScroll: true });
      $("comeback").scrollIntoView();
    } else if (values.get("date")) {
      $("by-date").scrollIntoView();
    }
  }
  if (!new URLSearchParams(location.hash.slice(1)).has("comeback")) {
    show(comebackChoice(items, "", cfg.comebackOpening));
  }
  visit();
  window.addEventListener("hashchange", visit);
}
