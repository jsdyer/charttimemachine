**[This section now runs in Chart Time Machine](https://coolcode.ca/charttimemachine/canadian78s/).** Run the commands below from `merged/canadian78s/`. Publish through the [host build](../../README.md). The original address remains a permanent shortcut.

# [Canadian 78s](https://coolcode.ca/canadian78s/)

Browse early Canadian recordings by release year, performer, composer or label. Pick a record and listen at Library and Archives Canada.

<!-- coolcode:guide -->
Pick the O Canada that credits the anthem composer. Turn over each pair of labels, then inspect a release for the full wording and links to the archive. Find the museum disc that lists both songs.
Search by title, performer, composer, label or release year. Surprise me chooses another matching record. Listen in the Library and Archives Canada viewer or try changing the speed of an illustrated disc.
<!-- /coolcode:guide -->

## Two songs, one title clue

[Try the first pair](https://coolcode.ca/canadian78s/#duet=1007622412) or [open the two-title surprise](https://coolcode.ca/canadian78s/#duet=1007652993.open). Three of six selected releases credit Calixa Lavallée, [the composer of the anthem music](https://www.canada.ca/en/canadian-heritage/services/anthem-canada/people-behind-anthem.html). The other three list Cartier and Labelle for *O Canada, mon pays, mes amours*. The 1921 and 1926 title statements specify Labelle’s music. A [separate Canadian Museum of History entry](https://www.historymuseum.ca/collections/archive/3354195) lists both works on a single 78. No matching of audio or physical copies is implied. The game uses release years and catalogue credits, with abbreviated titles until the reveal. Inspect replaces the current filters with an O Canada search and selects the exact record.

## Selection and rights

[Library and Archives Canada](https://www.canada.ca/en/library-archives/collection/research-help/arts-culture/gramophone-phonograph.html) provides the historic catalogue metadata. We selected varied performers from several result pages per decade when available, plus Canadian and French-language title searches. We favoured records with composer and label details. We omitted several labels associated with cylinders. The catalogue includes multiple formats and speeds, releases outside Canada, historic titles and later releases. No claim about exact speed, nationality or a complete discography follows from inclusion.

A viewer with an MP3 entry counts as audio listed. An image file counts as image listed. We do not check every playback request. Recordings, label scans and compositions have separate rights. We neither copy nor stream these files. Visitors follow archive links under the archive’s terms. The speed exercise is a silent mathematical illustration.

## Expand or customize

In web/data/settings.json, each duets pair contains two reviewed OCLC IDs, one for each song, with a unique first ID for sharing. The app omits incomplete or ambiguous pairs. Verify the titles and credits before adding pairs. Edit web/data/settings.json for the starting OCLC id, suggested searches or opening speed. Keep the nominal reference at 78 for this lesson. Add or revise a Library and Archives Canada results URL and its selected OCLC ids in scripts/selection.json. Verify the item, year, performer and archive viewer and enter the actual review date. Install beautifulsoup4 for re-import only and run `python3 scripts/import_records.py`. For a saved import use `--folder DIR` with results files named by page key and reader HTML under readers/ID. If catalogue pages move, locate the selected ids again before refreshing. Review the resulting web/data/records.json and rights notes. No automatic media imports or scheduled crawls.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool canadian78s`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

The browser downloads the same records for every search. The shared counter receives aggregate tool events. Following a link opens its destination. Review the selections in any link you choose to share.
