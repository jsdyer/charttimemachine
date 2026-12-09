// Server-only adapter. No public route until the permitted display and quotas are settled.
export async function listening(
  { artist, track },
  { approved = false, key, request = fetch } = {},
) {
  if (!approved || !key) return null;
  for (const s of [artist, track])
    if (typeof s !== "string" || !s.trim() || s.length > 200)
      throw Error("Missing credit");
  const url = new URL("https://ws.audioscrobbler.com/2.0/");
  url.search = new URLSearchParams({
    method: "track.getInfo",
    artist,
    track,
    autocorrect: "0",
    format: "json",
    api_key: key,
  });
  const norm = (s) => s.normalize("NFC").toLowerCase().trim();
  try {
    const r = await request(url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const t = (await r.json()).track;
    if (norm(t.name) !== norm(track) || norm(t.artist.name) !== norm(artist))
      return null;
    const source = new URL(t.url);
    if (
      source.origin !== "https://www.last.fm" ||
      !source.pathname.startsWith("/music/") ||
      source.username ||
      source.password ||
      source.href.includes(key)
    )
      return null;
    if (
      ![t.listeners, t.playcount].every(
        (n) => /^\d+$/.test(String(n)) && Number.isSafeInteger(+n),
      )
    )
      return null;
    return {
      provider: "Last.fm",
      url: source.href,
      listeners: +t.listeners,
      plays: +t.playcount,
      retrieved: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
