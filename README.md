# Chart Time Machine

[Open Chart Time Machine](https://coolcode.ca/charttimemachine/) · By Jeffrey Dyer

Pick a date to find the number one single on Canada’s RPM chart. Compare two birthdays, follow a song and open the original chart.

<!-- coolcode:guide -->
Try July 13, 1985, compare another birthday and save a two-song card. Search an artist to see their number-one dates. Open the linked RPM record for the rest of the chart when an exact date matches.
Try Birthday milestones for July 15, 1985. Pick the age 5 and age 10 listings, choose Show pair above, then save a card or copy a link with just the two chart dates. The later milestones fall outside the archive.
Open the Last.fm section on either record to find the song or artist and compare listening today with a Canadian chart date. Only following a link sends the search to Last.fm.
On June 27, 1970, follow The Beatles from the RPM single into a saved ListenBrainz artist chart or start an album search in Setlist Atlas.
<!-- /coolcode:guide -->

## Sources and interpretation

The fixed 1964–2000 index covers dated number-one singles. The last listed date on or before the input wins, within the covered range. A repeated credit counts once per listed date, including combined or holiday listings. Date matches connect to Library and Archives Canada (LAC) records. They do not establish that each title has been independently checked against a scan.

**Data attribution.** Dates, song and artist credits in [charts.json](web/data/charts.json) are adapted from the [annual Canadian lists](https://en.wikipedia.org/wiki/List_of_number-one_singles_in_Canada) by Wikipedia contributors. Each year links back from the interface to the page and its revision history. The adapted index is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). We selected RPM rows, expanded repeated cells, corrected text and matched dates to Top Singles item numbers from [RPMD by cdrini](https://github.com/cdrini/rpmd). Scans remain with [LAC](https://www.canada.ca/en/library-archives/collection/research-help/arts-culture/rpm.html). Data terms are separate from the software licence.

## Follow the artist

Chart Time Machine reads Chart Watch’s saved artist index from CoolCode once per visit. Matching compares the full credit with case and Unicode normalization, preserving accents and collaborations. The most recent period with a unique matching name supplies the link. Ties prefer shorter periods. If that file is unavailable, the RPM archive and Setlist Atlas links still work. Setlist Atlas carries the artist name into the Canadian store search, which runs only after you choose Find artists. Neither link includes the birthday, search box or comparison date.

## Expand or customize

Edit web/data/settings.json for the opening chart date, positive results limit, example artists and milestoneAges (distinct nonnegative whole years in ascending order, with zero for birth). Milestones use February 28 for leap-day birthdays in non-leap years. Gaps over eight days to the next listing flag a possible combined issue. The index does not identify combined issues definitively. Each charts.json row contains ISO date, title, credited artist and an array of LAC record numbers, empty if unmatched. Keep dates unique and sorted. For a rebuild, save English Wikipedia List_of_number-one_singles_of_YEAR_(Canada) HTML as wYEAR for 1964 through 2000 in a temporary directory. Save [RPMD metadata](https://archive.org/download/rpm_dataset/rpm_charts_pages_metadata.csv) there as rpm.csv. With beautifulsoup4 and lxml installed run python3 scripts/import_charts.py DIRECTORY and review the diff, especially changed dates, merged credits and missing scans. Update the year bounds and methodology if extending coverage. This closed historical series has no scheduled fetch. Shared URLs and downloaded cards contain the matched listings only.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool charttimemachine`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

No account, ads or saved profiles. Controls run in the browser. A shared link can include selections in its fragment. The shared counter receives aggregate tool events without the entered values. Following a source or related search opens its destination.

The server adapter in integrations/listening.mjs is tested with fixtures and stays outside the published site. The live interface offers ordinary links. After reviewing the reply, check attribution, consent and limits before connecting counts to an explicit request for a chart entry. Keep results temporary and label the retrieval date. Reserve LASTFM_API_KEY for the server if approved.
