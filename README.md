# Chart Time Machine

[Open Chart Time Machine](https://coolcode.ca/charttimemachine/) · By Jeffrey Dyer

Pick a date to find the number one single on Canada’s RPM chart. Compare two birthdays, follow a song and open the original chart.

<!-- coolcode:guide -->
Replay The Power of Love from three debuts. At week 13, look for Air Supply and Huey Lewis on the same page. Try Cherish next to compare the first and last artists.
Try July 13, 1985, compare another birthday and save a two-song card. Search an artist to see their number-one dates. Open the linked RPM record for the rest of the chart when an exact date matches.
Try Birthday milestones for July 15, 1985. Pick the age 5 and age 10 listings, choose Show pair above, then save a card or copy a link with just the two chart dates. The later milestones fall outside the archive.
Open the Last.fm section on either record to find the song or artist and compare listening today with a Canadian chart date. Only following a link sends the search to Last.fm.
On June 27, 1970, follow The Beatles from the RPM single into a saved ListenBrainz artist chart or start an album search in Setlist Atlas.
Compare the twelve Stars on 45 listings with five matching RPM archive dates. In the return chart, follow Torn across the week The Way took over.
<!-- /coolcode:guide -->

## Who got there fastest?

[Slide through The Power of Love](https://coolcode.ca/charttimemachine/#titles=1985-08-24&week=9). Starting at each artist’s debut, compare 13 printed chart weeks, open the ranks for the original issues, then pick any of the shared titles. The first and last artists link to the existing date comparison and PNG card. A title link includes only a public first-place date and, for the replay, a chart week.

The 14 titles and 30 credits come from grouping the annual index by title, ignoring capitalization only. Each distinct full credit counts once, even when a soloist also appears in a duet. The gap uses the earliest listed No. 1 date for each of the first and last credits in UTC. A matching title does not establish the composition. The [Academy](https://www.oscars.org/oscars/ceremonies/1986/L) identifies the film song’s writers. [Dion’s official credits](https://www.celinedion.com/discography/my-love-essential-collection/) and [MusicBrainz](https://musicbrainz.org/release/592e2a44-ff25-4388-abc3-02a9d952072d) connect her recording to the Rush song. The Merrilee Rush spelling follows the July 6, 1968 RPM scan (LAC 4995) and [Recording Academy](https://www.grammy.com/artists/merrilee-rush/14074/).

For the replay, 39 positions were transcribed from the archived RPM singles scans in [RPMD](https://archive.org/details/rpm_dataset). The printed weeks column treats NEW as week 1. A break between December 25 and January 10 skips calendar time without adding a chart point. On LAC item 340, Air Supply enters at No. 90 while Huey Lewis and the News sit at No. 4. Items 1427, 1432, 1575 and 1579 show All for Love at No. 1 with Dion at No. 2. The evidence table links each position to its LAC record. The scanned pages are not redistributed here.

## Sources and interpretation

The fixed 1964–2000 index covers dated number-one singles. The last listed date on or before the input wins, within the covered range. A repeated credit counts once per listed date, including combined or holiday listings. Date matches connect to Library and Archives Canada (LAC) records. They do not establish that each title has been independently checked against a scan.

**Data attribution.** Dates, song and artist credits in [charts.json](web/data/charts.json) are adapted from the [annual Canadian lists](https://en.wikipedia.org/wiki/List_of_number-one_singles_in_Canada) by Wikipedia contributors. Each year links back from the interface to the page and its revision history. The adapted index is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). We selected RPM rows, expanded repeated cells, corrected text and matched dates to Top Singles item numbers from [RPMD by cdrini](https://github.com/cdrini/rpmd). Scans remain with [LAC](https://www.canada.ca/en/library-archives/collection/research-help/arts-culture/rpm.html). Data terms are separate from the software licence.

## Follow the artist

Chart Time Machine reads Chart Watch’s saved artist index from CoolCode once per visit. Matching compares the full credit with case and Unicode normalization, preserving accents and collaborations. The most recent period with a unique matching name supplies the link. Ties prefer shorter periods. If that file is unavailable, the RPM archive and Setlist Atlas links still work. Setlist Atlas carries the artist name into the Canadian store search, which runs only after you choose Find artists. Neither link includes the birthday, search box or comparison date.

## Expand or customize

Edit web/data/settings.json for the opening chart date, positive results limit, example artists and milestoneAges (distinct nonnegative whole years in ascending order, with zero for birth). Milestones use February 28 for leap-day birthdays in non-leap years. Gaps over eight days to the next listing flag a possible combined issue. The index does not identify combined issues definitively. Each charts.json row contains ISO date, title, credited artist and an array of LAC record numbers, empty if unmatched. Keep dates unique and sorted. For a rebuild, save English Wikipedia List_of_number-one_singles_of_YEAR_(Canada) HTML as wYEAR for 1964 through 2000 in a temporary directory. Save [RPMD metadata](https://archive.org/download/rpm_dataset/rpm_charts_pages_metadata.csv) there as rpm.csv. With beautifulsoup4 and lxml installed run python3 scripts/import_charts.py DIRECTORY and review the diff, especially changed dates, merged credits and missing scans. Update the year bounds and methodology if extending coverage. This closed historical series has no scheduled fetch. Shared URLs and downloaded cards contain the matched listings only.

The shared title picker rebuilds from the full local index on every load. To correct the replay, open the LAC chart or find the corresponding Top Singles PDF by item number in the RPMD chart pages ZIP. Compare the week, rank and artist on the scan. Edit the issue date, printed chart week, rank and LAC item number in web/power.mjs. Check the adjacent issues, any captions in web/title-model.mjs and the evidence links in web/index.html. Rerun the tests and publication steps below. A replay is shown only when the full set of credits and first No. 1 dates still matches.

### Chart guides

The build generates four linked pages in `rpm/` from the same dated archive. Use the filter to find a song, year or credit. Open a row for its full history and follow the dated links to the matching selection in the tool. The controls work locally. The tables and source links work with scripts disabled. Opening a comparison starts the interactive explorer, which uses JavaScript.

- [Christmas leaders](https://coolcode.ca/charttimemachine/rpm/christmas-number-ones/) use the last date on or before each December 25 inside the archive. A missing record may come with an earlier link only for the very same song and credit. The dates span Christmas 1964 through Christmas 1999.
- [Bryan Adams](https://coolcode.ca/charttimemachine/rpm/bryan-adams/) counts distinct titles under two reviewed credits. The multi-artist credit stays intact.
- [Longest runs](https://coolcode.ca/charttimemachine/rpm/longest-number-one-runs/) groups consecutive dates with the same title and full credit. Compare the publication gap in the [1981 annual list](https://en.wikipedia.org/wiki/List_of_number-one_singles_of_1981_(Canada)) with the dates matching RPMD. Each bar counts listings, including carried-forward dates.
- [Returns to number one](https://coolcode.ca/charttimemachine/rpm/returns-to-number-one/) requires a different title or credit between two runs. Each return includes the leaders in between. The closest dates can be opened as a pair.

After changing the archive, confirm the examples and date bounds in `scripts/rpm_pages.py`. Review artist credit variants, counts, annual list notes and the publication gap before updating the test expectations. Keep the existing archive licence and the dated links. Guide pages appear before the shared navigation pass. The hub supplies their sitemap entries through its use cases.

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
