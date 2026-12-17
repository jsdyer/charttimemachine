export const key = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}|['’]/gu, "")
    .toLowerCase()
    .trim();
export function lookup(rows, date) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    date < rows[0][0] ||
    date > rows.at(-1)[0] ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return -1;
  return rows.findLastIndex((r) => r[0] <= date);
}
export const search = (rows, q) => {
  const words = key(q).split(/\s+/);
  return rows.filter((r) => {
    const text = key(r.slice(0, 3).join(" "));
    return words.every((w) => text.includes(w));
  });
};
export const list = (d) =>
  "https://en.wikipedia.org/wiki/List_of_number-one_singles_of_" +
  d.slice(0, 4) +
  "_(Canada)";
export const archive = (id) =>
  "https://recherche-collection-search.bac-lac.gc.ca/eng/home/record?IdNumber=" +
  id +
  "&app=rpm";
export const date = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

// Add calendar years in UTC. Use February 28 when an anniversary has no leap day.
export function milestones(rows, birth, ages) {
  if (!/^\d{4}-\d\d-\d\d$/.test(birth) || !Number.isFinite(Date.parse(birth))
      || new Date(birth).toISOString().slice(0, 10) !== birth) return [];
  return ages.map((age) => {
    const stamp = new Date(birth);
    stamp.setUTCFullYear(stamp.getUTCFullYear() + age);
    const leap = stamp.getUTCDate() !== Number(birth.slice(8));
    if (leap) stamp.setUTCDate(0);
    const anniversary = stamp.toISOString().slice(0, 10);
    const i = lookup(rows, anniversary);
    const entry = rows[i];
    if (!entry) return { age, leap };
    const days = (d) => (Date.parse(d) - Date.parse(entry[0])) / 86400000;
    return {
      age, leap, entry,
      lag: days(anniversary),
      spacing: rows[i + 1] ? days(rows[i + 1][0]) : null,
    };
  });
}

// Match the complete printed credit, retaining accents and joint names.
// Discard duplicate credits within a chart. Newest completed edition wins.
const credit = (s) => s.normalize("NFC").trim().toLowerCase();
export function artistCharts(data) {
  const found = new Map();
  for (const period of ["week", "month", "quarter", "half_yearly", "year"]) {
    const editions = period === "week" ? data.weeks : data.periods?.[period];
    for (const { start, end, rows } of editions || []) {
      if (![start, end].every((d) => /^\d{4}-\d\d-\d\d$/.test(d) &&
          Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d) || start > end) continue;
      const ranks = new Map();
      rows.forEach(({title,ambiguous}, i) => {
        const name = credit(title);
        ranks.set(name, ambiguous || ranks.has(name) ? 0 : i + 1);
      });
      for (const [name, rank] of ranks) {
        if (name && rank && (!found.has(name) || found.get(name).end < end))
          found.set(name, {period, start, end, rank});
      }
    }
  }
  return found;
}

export function artistLinks(artist, charts) {
  const links = [];
  if (!artist.trim() || /\p{Cc}/u.test(artist)) return links;
  if (artist.length <= 150) links.push({
    text: "Find albums by " + artist + " in Setlist Atlas →",
    url: "https://coolcode.ca/setlistatlas/#albums&" + new URLSearchParams({artist, store:"CA"}),
  });
  const hit = charts?.get(credit(artist));
  if (hit) {
    const {start, end, period, rank} = hit;
    const query = new URLSearchParams({chart:"artists", period, week:start});
    const when = new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"})
      .formatRange(new Date(start),new Date(end));
    links.push({
      text: "Chart Watch · ListenBrainz artist #" + rank + " · " + when + " →",
      url: "https://coolcode.ca/chartwatch/?" + query + "#" + new URLSearchParams({credit:artist}),
    });
  }
  return links;
}
