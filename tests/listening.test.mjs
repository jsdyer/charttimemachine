import test from "node:test";
import assert from "node:assert/strict";
import { listening } from "../integrations/listening.mjs";
test("off by default, only exact track and artist matches yield attributed counts", async () => {
  let calls = 0;
  const q = { artist: "Artist", track: "Track" },
    options = {
      key: "fake-secret",
      request: async (u) => {
        calls++;
        assert.equal(u.searchParams.get("method"), "track.getInfo");
        return Response.json({
          track: {
            artist: { name: q.artist },
            name: q.track,
            url: "https://www.last.fm/music/Artist/_/Track",
            listeners: "12",
            playcount: "30",
          },
        });
      },
    };
  assert.equal(await listening(q, options), null);
  assert.equal(calls, 0);
  options.approved = true;
  const result = await listening(q, options);
  assert.equal(result.listeners, 12);
  assert.equal(result.plays, 30);
  assert.ok(Date.parse(result.retrieved));
  assert.equal(await listening({ ...q, track: "Remix" }, options), null);
});
