import { mountComeback } from "./comeback.mjs";
import { mountTitles } from "./titles.mjs";
import {
  $,
  box,
  button,
  el,
  fail,
  link,
  num,
  params,
  read,
  ready,
} from "./common.mjs";
import { archive, artistCharts, artistLinks, date, key, list, lookup, milestones, search } from "./model.mjs";
function listening(song, artist) {
  const panel = el("details", null, "listening");
  const search = (title, kind, q) => {
    const a = link(
      title,
      "https://www.last.fm/search/" + kind + "?q=" + encodeURIComponent(q),
    );
    a.rel = "noreferrer";
    return a;
  };
  panel.append(
    el("summary", "Are people still playing it? · Last.fm"),
    el(
      "p",
      "Open Last.fm and check the artist and recording. Listeners count different accounts. Plays count repeat listens too. Both describe Last.fm activity across time and countries. The RPM chart above covers one Canadian chart date.",
    ),
    box(
      "div",
      "refs",
      search("Find this recording ↗", "tracks", artist + " " + song),
      search("Explore the artist ↗", "artists", artist),
    ),
  );
  return panel;
}
function save(records) {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 210 + records.length * 370;
  const g = c.getContext("2d");
  g.fillStyle = "#25163f";
  g.fillRect(0, 0, c.width, c.height);
  function line(t, x, y, size, color, w) {
    g.fillStyle = color;
    g.font = "bold " + size + "px system-ui";
    g.fillText(t, x, y, w);
  }
  line("CANADA   /   RPM NUMBER ONES", 60, 81, 42, "#ffcb53", 1070);
  records.forEach(([d, s, a], i) => {
    const y = 120 + i * 370;
    g.fillStyle = i ? "#a9f1de" : "#ffbbbf";
    g.fillRect(50, y, 1100, 340);
    for (const [r, col] of [
      [118, "#201631"],
      [56, "#ffcb53"],
      [10, "#201631"],
    ]) {
      g.beginPath();
      g.arc(200, y + 170, r, 0, 2 * Math.PI);
      g.fillStyle = col;
      g.fill();
    }
    line(date(d), 355, y + 94, 39, "#452653", 730);
    line(s, 355, y + 180, 67, "#211331", 730);
    line(a, 355, y + 246, 46, "#211331", 730);
  });
  line(
    "CoolCode.ca/charttimemachine/    ·    RPM via Wikipedia contributors, CC BY-SA 4.0",
    50,
    c.height - 36,
    26,
    "#fff",
    1100,
  );
  const a = link("", c.toDataURL());
  a.download = "canada-" + records.map((r) => r[0]).join("-") + ".png";
  a.click();
}
async function main() {
  const [rows, cfg] = await Promise.all(["charts", "settings"].map(read));
  // Fixed same-site download. Birth dates and searches never enter the request.
  const charts = fetch("../chartwatch/data/artists.json", {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout?.(12000),
  }).then((r) => r.ok ? r.json() : null).then(artistCharts).catch(() => null);
  function follow(artist) {
    const panel = el("div", null, "refs follow");
    const initial = artistLinks(artist);
    for (const item of initial) panel.append(link(item.text, item.url));
    charts.then((index) => {
      if (!index || !panel.isConnected) return;
      for (const item of artistLinks(artist, index).slice(initial.length))
        panel.append(link(item.text, item.url));
    });
    return panel;
  }
  const first = rows[0][0],
    last = rows.at(-1)[0];
  for (const id of ["date", "other"])
    Object.assign($(id), { min: first, max: last, onchange: draw });
  $("date").value = params.get("date") || cfg.date;
  $("other").value = params.get("other") || "";
  $("range").textContent =
    date(first) +
    " to " +
    date(last) +
    " · " +
    num(rows.length) +
    " listed dates. Between dates we use the preceding listing.";
  const index = (id) => lookup(rows, $(id).value),
    state = () =>
      Object.fromEntries(
        ["date", "other"].flatMap((id) =>
          index(id) < 0 ? [] : [[id, rows[index(id)][0]]],
        ),
      );
  let limit = cfg.limit;
  function choose(i) {
    $("date").value = rows[i][0];
    draw();
  }
  function record(i) {
    if (i < 0)
      return box(
        "section",
        "record",
        el("h2", "Choose a date in the archive"),
        el("p", date(first) + " through " + date(last) + "."),
      );
    const [d, s, a, ids] = rows[i],
      same = rows.filter((r) => key(r[1]) === key(s) && key(r[2]) === key(a));
    const disc = el("div", "#1", "disc");
    disc.setAttribute("aria-hidden", "true");
    return box(
      "section",
      "record",
      disc,
      el("div", "RPM  /  " + date(d), "eyebrow"),
      el("h2", s),
      el("p", a, "artist"),
      button(
        same.length +
          " listing" +
          (same.length === 1 ? "" : "s") +
          " at number one →",
        () => {
          $("find").value = s + " " + a;
          filter();
          $("find").focus();
        },
        "plain",
      ),
      box(
        "div",
        "refs",
        ...ids.map((v, j) =>
          link(
            "Open RPM chart" +
              (ids.length > 1 ? " · record " + (j + 1) : "") +
              " ↗",
            archive(v),
          ),
        ),
        ...(ids.length
          ? []
          : [el("p", "No exact archive date match. Check the annual list.")]),
        link("Annual singles list ↗", list(d)),
      ),
      follow(a),
      listening(s, a),
    );
  }
  function draw() {
    $("shared").textContent = "";
    const i = index("date"),
      j = index("other"),
      pair = !!$("other").value;
    const near = box("section", "panel", el("h2", "Around this date"));
    if (i >= 0)
      for (
        let n = Math.max(0, i - 2);
        n <= Math.min(rows.length - 1, i + 2);
        n++
      ) {
        const [d, s, a] = rows[n],
          b = button("", () => choose(n), "hit");
        b.append(el("span", date(d)), el("strong", s), el("span", a));
        b.setAttribute("aria-pressed", String(n === i));
        near.append(b);
      }
    $("deck").replaceChildren(record(i), pair ? record(j) : near);
    $("prev").disabled = i <= 0;
    $("next").disabled = i < 0 || i === rows.length - 1;
    $("card").disabled = $("share").disabled = i < 0 || (pair && j < 0);
    $("card").onclick = () => save(pair ? [rows[i], rows[j]] : [rows[i]]);
  }
  function filter(reset = true) {
    if (reset) limit = cfg.limit;
    const hits = search(rows, $("find").value);
    $("summary").textContent =
      num(hits.length) +
      " matching dates · " +
      num(new Set(hits.map((r) => key(r[1] + " " + r[2]))).size) +
      " distinct song and artist credits. Choose a date to see its chart above.";
    $("hits").replaceChildren(
      ...hits.slice(0, limit).map(([d, s, a]) => {
        const b = button(
          "",
          () => {
            choose(lookup(rows, d));
            $("date").focus();
            $("date").scrollIntoView({ block: "center" });
          },
          "hit",
        );
        b.append(el("span", date(d)), el("strong", s), el("span", a));
        return b;
      }),
    );
    $("more").hidden = hits.length <= limit;
  }
  // The birthday remains private even when the visitor changes the chart pair.
  function showMilestones() {
    const items = milestones(rows, $("birth").value, cfg.milestoneAges);
    const strip = $("strip"), picks = [];
    strip.replaceChildren();
    function selection() {
      const chosen = picks.filter(({ input }) => input.checked);
      for (const { input } of picks)
        input.disabled = chosen.length === 2 && !input.checked;
      $("pair").disabled = chosen.length !== 2;
      $("pick-status").textContent = !items.length
        ? "Enter a birth date to start."
        : picks.length < 2
          ? "Fewer than two dates in the archive. Try another year."
          : chosen.length + " of 2 selected" + (chosen.length === 2 ? " · Clear one to switch." : "");
      $("pair").onclick = () => {
        if (chosen.length !== 2) return;
        $("date").value = chosen[0].chart;
        $("other").value = chosen[1].chart;
        draw();
        $("deck").focus();
        $("deck").scrollIntoView({ block: "start" });
      };
    }
    for (const { age, entry, leap, lag, spacing } of items) {
      const title = el("strong", age ? "Age " + age : "Birth");
      if (!entry) {
        strip.append(box("div", "outside", title, el("small", "Outside chart coverage")));
        continue;
      }
      const [chart, song, artist, ids] = entry, input = el("input");
      input.type = "checkbox";
      input.onchange = selection;
      picks.push({ input, chart });
      const notes = [lag ? lag + (lag === 1 ? " day earlier" : " days earlier") : "Exact chart date"];
      if (leap) notes.push("Feb 28 used");
      if (spacing > 8) notes.push(spacing + " days to next listing · possible combined issue");
      if (!ids.length) notes.push("No exact archive match");
      strip.append(box("div", "milestone",
        box("label", "", box("span", "age", input, title),
          el("b", song), el("span", artist), el("span", date(chart))),
        el("small", notes.join(" · ")),
        ids.length ? link("RPM record ↗", archive(ids[0])) : link("Annual list ↗", list(chart))));
    }
    selection();
  }
  function useFirstDate() {
    $("birth").value = $("date").value;
    showMilestones();
  }
  $("to-strip").onclick = () => {
    $("birth").focus({ preventScroll: true });
    $("milestones").scrollIntoView({ block: "start" });
  };
  $("birth").oninput = showMilestones;
  $("use-date").onclick = useFirstDate;
  $("date").oninput = useFirstDate;
  if (!params.has("date")) $("birth").value = $("date").value;
  showMilestones();
  $("prev").onclick = () => choose(index("date") - 1);
  $("next").onclick = () => choose(index("date") + 1);
  $("random").onclick = () => choose(Math.floor(Math.random() * rows.length));
  $("clear").onclick = () => {
    $("other").value = "";
    draw();
  };
  $("find").oninput = () => filter();
  $("more").onclick = () => {
    limit += cfg.limit;
    filter(false);
  };
  $("reset").onclick = () => {
    $("find").value = "";
    filter();
  };
  $("examples").append(
    ...cfg.artists.map((a) =>
      button(a, () => {
        $("find").value = a;
        filter();
      }),
    ),
  );
  // Opening a second dated link in this tab changes the fragment without reloading.
  function loadPair() {
    const incoming = new URLSearchParams(location.hash.slice(1));
    const date = incoming.get("date"), other = incoming.get("other");
    if (!date || lookup(rows, date) < 0 || (other && lookup(rows, other) < 0)) return;
    $("date").value = date;
    $("other").value = other || "";
    draw();
  }
  window.addEventListener("hashchange", loadPair);
  ready(state);
  $("share").textContent = "Copy chart link";
  draw();
  filter();
  mountComeback(rows, cfg, loadPair);
  mountTitles(rows,loadPair);
}
main().catch(fail);
