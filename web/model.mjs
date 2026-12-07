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
