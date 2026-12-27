// Work in UTC calendar days. A Feb 29 anniversary falls on Feb 28 in short years.
const daysBetween = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;

export function difference(a, b) {
  let years = Number(b.slice(0, 4)) - Number(a.slice(0, 4));
  const stamp = new Date(a);
  const anniversary = () => {
    stamp.setUTCFullYear(Number(a.slice(0, 4)) + years, Number(a.slice(5, 7)) - 1, Number(a.slice(8)));
    if (stamp.getUTCDate() !== Number(a.slice(8))) stamp.setUTCDate(0);
    return stamp.toISOString().slice(0, 10);
  };
  if (anniversary() > b) years--;
  return { years, extra: daysBetween(anniversary(), b), days: daysBetween(a, b) };
}

// Each occurrence advances the cursor, even for a repeat week or a short gap.
// Keep the longest qualifying interval per exact credit. The first wins a tie.
export function comebacks(rows, minimum) {
  const last = new Map(), best = new Map();
  for (const end of rows) {
    const artist = end[2];
    const start = last.get(artist);
    last.set(artist, end);
    if (!start || start[1] === end[1]) continue;
    const span = difference(start[0], end[0]);
    if (span.years < minimum || best.get(artist)?.days >= span.days) continue;
    const featured = artist === "George Harrison" && start[0] === "1971-01-16" && end[0] === "1988-01-16";
    const id = featured ? "harrison" : start[0] + "_" + end[0];
    best.set(artist, { id, artist, start, end, ...span });
  }
  return [...best.values()].sort((a, b) => b.days - a.days);
}

export function guesses({ id, years, days }, minimum = 2) {
  if (id === "harrison") return [7, years, 27];
  // Vary the correct button and distractors without moving them on reload.
  const shorter = years - 2 >= minimum ? years - 2 : years + 1;
  const steps = [years, shorter, years + 2 + days % 3];
  return steps.slice(days % 3).concat(steps.slice(0, days % 3));
}

export const comebackLink = (id, reveal) =>
  "#comeback=" + id + "&view=" + (reveal ? "answer" : "play");

export function comebackChoice(items, hash, opener) {
  const values = new URLSearchParams(hash.replace(/^#/, ""));
  const selected = items.find(item => item.id === values.get("comeback"));
  return {
    item: selected || items.find(item => item.id === opener) || items[0],
    reveal: !!selected && values.get("view") === "answer",
    missing: values.has("comeback") && !selected,
  };
}
