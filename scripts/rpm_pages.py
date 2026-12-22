"""Read the closed RPM index as dated listings, separately from matched chart records."""
from collections import defaultdict
from datetime import date
from html import escape
from itertools import groupby
import json
from urllib.parse import urlencode

ROOT = "https://coolcode.ca/charttimemachine/"
ARCHIVE = "https://recherche-collection-search.bac-lac.gc.ca/eng/home/record"
ANNUAL = "https://en.wikipedia.org/wiki/List_of_number-one_singles_of_{}_(Canada)"
TITLES = {
    "christmas-number-ones": "Christmas number ones in Canada, 1964–1999",
    "bryan-adams": "Bryan Adams number-one singles in Canada’s RPM charts",
    "longest-number-one-runs": "Longest number-one runs on Canada’s RPM singles chart",
    "returns-to-number-one": "Songs that returned to number one in Canada",
}
ADAMS = {"Bryan Adams", "Bryan Adams, Rod Stewart and Sting"}


def identity(row):
    return tuple(row[1:3])


def read_index(path):
    rows = json.loads(path.read_text(encoding="utf-8"))
    for i, (stamp, song, credit, ids) in enumerate(rows):
        if (date.fromisoformat(stamp).isoformat() != stamp or (i and stamp <= rows[i-1][0])
                or not song.strip() or not credit.strip() or not isinstance(ids, list)
                or any(type(n) is not int or n <= 0 for n in ids)):
            raise ValueError(f"Check RPM listing {stamp}")
    if rows[0][0] != "1964-06-22" or rows[-1][0] != "2000-11-06":
        raise ValueError("Review the coverage dates on the RPM guides")
    return rows


def runs(rows):
    """Consecutive entries with unchanged title and full artist credit."""
    return [list(group) for _, group in groupby(rows, identity)]


def returns(groups):
    """Pair two successive runs of one exact recording and retain all leaders between."""
    last = {}
    for i, group in enumerate(groups):
        key = identity(group[0])
        if key in last:
            j = last[key]
            yield groups[j], groups[j+1:i], group
        last[key] = i


def pretty(day):
    d = date.fromisoformat(day)
    return f"{d:%b} {d.day}, {d.year}"


def chart(day, text, second=None):
    args = {"date": day}
    if second:
        args["other"] = second
    return f'<a href="../../#{escape(urlencode(args))}">{escape(text)}</a>'


def sources(row):
    day, _, _, ids = row
    matches = [f'<a href="{ARCHIVE}?IdNumber={n}&amp;app=rpm">RPM {n}</a>' for n in ids]
    matches = matches or ['<span class="unmatched">No exact record</span>']
    matches.append(f'<a href="{ANNUAL.format(day[:4])}">{day[:4]} list</a>')
    return '<span class="proof">' + ''.join(matches) + '</span>'


def log(rows, show_titles=False):
    entries = []
    for row in rows:
        day, title, artist, _ = row
        credit = f'<span>{escape(title)} · {escape(artist)}</span>' if show_titles else ''
        entries.append(f'<li>{chart(day,pretty(day))}{credit}{sources(row)}</li>')
    return f'<ol class="dates">{"".join(entries)}</ol>'


def holiday(rows):
    listings = []
    for y in range(date.fromisoformat(rows[0][0]).year, date.fromisoformat(rows[-1][0]).year + 1):
        target = date(y, 12, 25)
        if not rows[0][0] <= target.isoformat() <= rows[-1][0]:
            continue
        row = next(r for r in reversed(rows) if r[0] <= target.isoformat())
        lag = (target - date.fromisoformat(row[0])).days
        if lag > 7:
            raise ValueError(f"Review Christmas coverage for {y}")
        listings.append((y, row, lag))
    return listings


def christmas(rows):
    listings = holiday(rows)
    exact = sum(lag == 0 for _, _, lag in listings)
    with_record = sum(bool(r[3]) for _, r, _ in listings)
    alanis = [r for y, r, _ in listings if r[2] == "Alanis Morissette"]
    lead = ("Alanis Morissette led Canada’s RPM singles chart at Christmas three times in four years. "
            f"Find the song, artist and chart date for each of {len(listings)} Christmases from 1964 to 1999.")
    feature = (f"<em>{escape(alanis[0][1])}</em> led in 1995, <em>{escape(alanis[1][1])}</em> in 1996 and "
               f"<em>{escape(alanis[2][1])}</em> in 1998. Each of those three Christmas listings lacks a matching archive record. "
               "The earlier RPM links below show the same songs on the preceding charts.")
    examples = {r[0]: rows[i-1] for i,r in enumerate(rows) if i and identity(rows[i-1]) == identity(r)}
    body = []
    for y, row, lag in reversed(listings):
        day, title, artist, ids = row
        gap = "Dec 25 exactly" if not lag else f"{lag} day{'s' if lag!=1 else ''} before Christmas"
        prev = examples.get(day)
        earlier = ''
        if not ids and prev and prev[3]:
            earlier = (f'<div class="previous">Same leader on {chart(prev[0], pretty(prev[0]))}'
                       f'{sources(prev)}</div>')
        body.append(f"""<li class="entry holiday"><strong>{y}</strong>
<div><h3>{escape(title)}</h3>{escape(artist)}</div>
<div>{chart(day, pretty(day))}<small>{gap}</small></div>{sources(row)}{earlier}</li>""")
    note = (f"For each December 25 we used the last listing on or before that day. {exact} dates fall on Christmas Day. "
            f"{with_record} of {len(listings)} selections match an RPM archive record. These are chart leaders of any genre. "
            "The series ends in November 2000, before that Christmas.")
    return lead, "Three Christmases for Alanis", feature, chart(alanis[0][0], "Compare 1995 with 1998",alanis[-1][0]), "Find your Christmas year", note, body


def adams(rows):
    cuts = defaultdict(list)
    for group in runs(rows):
        if group[0][2] in ADAMS:
            cuts[identity(group[0])].append(group)
    solo = sum(artist == 'Bryan Adams' for _,artist in cuts)
    total = sum(len(g) for groups in cuts.values() for g in groups)
    lead = (f"Bryan Adams reached number one on Canada’s RPM singles chart with {len(cuts)} titles across {total} listed dates. "
            f"That includes {solo} solo credits and one collaboration with Rod Stewart and Sting.")
    left = cuts[('Please Forgive Me', 'Bryan Adams')][0]
    right = cuts[('All for Love', 'Bryan Adams, Rod Stewart and Sting')][0]
    if rows.index(right[0]) != rows.index(left[-1])+1:
        raise ValueError("Review the Bryan Adams handover")
    feature = (f"After {len(left)} consecutive listings for <em>Please Forgive Me</em>, the next {len(right)} went to "
               f"<em>All for Love</em>. The song changed on {pretty(right[0][0])}. Adams stayed in the credits for all {len(left)+len(right)} dates.")
    body = []
    for (title, credit), groups in cuts.items():
        entries = [r for g in groups for r in g]
        count = len(entries)
        split = (" + ".join(str(len(g)) for g in groups) + " dates in separate runs") if len(groups)>1 else "One run"
        body.append(f"""<li class="entry"><details><summary><span>{escape(title)}<small>{escape(credit)} · {split}</small></span>
<strong>{count} date{'s' if count>1 else ''}</strong></summary>
{log(entries)}</details><div class="start">{chart(entries[0][0], 'First listed at #1 on '+pretty(entries[0][0]))}</div></li>""")
    note = ("The first date is the first time each single appears at the top. A return to number one adds another run to the same title. "
            "Only the two full credits shown here are counted. Open a song for all its dates and sources.")
    return lead, "When did Adams replace himself?", feature, chart(left[-1][0], "See the handover in January 1994",right[0][0]), "Every title in order of arrival",note,body


def longest(rows):
    groups = sorted((g for g in runs(rows) if len(g)>=8),key=lambda g:-len(g))
    first = groups[0]
    complete = next(g for g in groups if all(r[3] for r in g))
    lead = (f"{first[0][1]} leads the RPM index with {len(first)} consecutive dates. {complete[0][2]} has the longest run "
            f"with an archive match on every date, at {len(complete)} listings.")
    feature = (f'The <a href="{ANNUAL.format(1981)}">1981 annual list</a> reports a publication gap from July 11 to August 22. '
               "The index carries Stars on 45 across those seven dates. Only the first five dates have matching records. "
               "Lou Bega’s <em>Mambo No. 5</em> has a match on all eleven dates in 1999.")
    body = []
    for g in groups:
        day, title, artist, _ = g[0]
        matched = sum(bool(r[3]) for r in g)
        marks = ''.join(f'<i class="{"yes" if r[3] else "no"}"></i>' for r in g)
        body.append(f"""<li class="entry"><details><summary><span>{escape(title)}<small>{escape(artist)} · {pretty(day)} to {pretty(g[-1][0])}</small></span>
<strong>{len(g)} dates</strong></summary>
{log(g)}</details><div class="bars"><span aria-hidden="true" class="marks" style="--longest:{len(first)}">{marks}</span>
<span>{matched} of {len(g)} matched</span></div></li>""")
    note = ("We grouped consecutive listings with identical title and credit, keeping runs of eight or more dates. Ties appear in date order. "
            "Each block is one listed date. Solid blocks have an archive match. Stripes mean no exact match. Open a run to check individual dates. "
            "Madonna’s Music was still on top at the archive’s end.")
    return lead, "Why 12 dates can mean five issues",feature,chart(first[0][0],"Compare the two opening charts",complete[0][0]), "Number-one runs of eight dates or more",note,body


def comebacks(rows):
    pairs = list(returns(runs(rows)))
    songs = {identity(g[0]) for _,_,g in pairs}
    lead = (f"{len(songs)} singles returned to number one on Canada’s RPM chart after another song took over. "
            "Find the earlier run, the intervening hits and the return date for each one.")
    old, middle, new = next(p for p in pairs if p[0][0][1] == 'Torn')
    feature = (f"Natalie Imbruglia’s <em>Torn</em> held the top spot for {len(old)} listings before Fastball’s "
               f"<em>The Way</em> took over on {pretty(middle[0][0][0])}. The next chart brought <em>Torn</em> back for {len(new)} more dates. "
               f"That gives it {len(old)+len(new)} dates in total, with a break in the middle.")
    body = []
    for earlier, gap, later in reversed(pairs):
        day, song, artist, _ = later[0]
        others = " then ".join(f'<em>{escape(g[0][1])}</em> by {escape(g[0][2])}' for g in gap)
        turns = [r for g in gap for r in g]
        body.append(f"""<li class="entry"><details><summary><span>{escape(song)}<small>{escape(artist)}</small></span>
<strong>Back {pretty(day)}</strong></summary>
{log([*earlier,*turns,*later], show_titles=True)}</details>
<p>In between · {others}</p><div class="start">{chart(earlier[-1][0], "Compare "+pretty(earlier[-1][0])+" and "+pretty(day), day)}</div></li>""")
    note = ("A return requires a different number one in between. We matched both song title and full artist credit exactly. "
            "A gap in the issue dates alone never counts as an interruption. Open a song to see the complete sequence.")
    return lead, "Who interrupted Torn?",feature,chart(middle[0][0][0],"Compare the two June 1998 charts",new[0][0]), "Every return, most recent first",note,body


def nav(skip=None):
    prefix = '../' if skip else './rpm/'
    return '<ul class="features">' + ''.join(
        f'<li><a href="{prefix}{slug}/">{escape(title)}</a></li>'
        for slug,title in TITLES.items() if slug!=skip)+'</ul>'


def publish(stage):
    rows = read_index(stage/'data/charts.json')
    directory = stage/'rpm'
    directory.mkdir()
    builders = {"christmas-number-ones": christmas, "bryan-adams": adams,
                "longest-number-one-runs": longest, "returns-to-number-one": comebacks}
    for slug, build in builders.items():
        title = TITLES[slug]
        lead, heading, feature, pair, subhead, method, body = build(rows)
        html = f"""<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>{escape(title)} · CoolCode</title>
<meta name="description" content="{escape(lead)}"><link rel="canonical" href="{ROOT}rpm/{slug}/">
<link rel="icon" href="../../mark.svg" type="image/svg+xml"><link rel="stylesheet" href="../../common.css">
<link rel="stylesheet" href="../../style.css"><link rel="stylesheet" href="../../rpm.css">
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script>
<script type="module" src="../../rpm.mjs"></script></head><body data-tool-id="charttimemachine">
<a class="skip" href="#main">Skip to content</a>
<header><a href="../../"><img src="../../mark.svg" width="34" alt="">Chart Time Machine</a>
<nav><a href="#list">Find a song</a><a href="#sources">Sources</a></nav></header>
<main class="guide" id="main" data-no-coolcode-discovery>
<div class="intro"><div class="kicker">Canada on the radio · RPM singles</div>
<h1>{escape(title)}</h1><p>{escape(lead)}</p>
<p data-coolcode-commitments><small>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></small></p></div>
<aside class="sleeve"><div aria-hidden="true" class="disc">RPM</div><h2>{heading}</h2><p>{feature}</p>{pair}</aside>
<section id="list"><h2>{subhead}</h2><p>{escape(method)}</p>
<div id="browse" hidden><label>Filter by title, artist or year<input type="search" id="needle" autocomplete="off"></label>
<button type="button" id="clear">Show all</button><span role="status" id="count"></span></div>
<ol id="matches">{''.join(body)}</ol></section>
<section id="sources"><h2>How to check a listing</h2>
<p>Choose a date to open the same entry in Chart Time Machine. RPM numbers link to Top Singles records at
<a href="https://www.canada.ca/en/library-archives/collection/research-help/arts-culture/rpm.html">Library and Archives Canada</a>.
We matched records by date using <a href="https://archive.org/details/rpm_dataset">RPMD by cdrini</a>.
A date match alone cannot verify the title printed on a scan. Missing matches can also reflect date differences.</p>
<p>The <a href="../../data/charts.json">downloadable index</a> has {len(rows):,} dates from {pretty(rows[0][0])} to {pretty(rows[-1][0])}.
A listing can repeat during a holiday or publishing break. Each listed date counts once, even with multiple archive records.</p>
<p>Credits and dates adapted from <a href="https://en.wikipedia.org/wiki/List_of_number-one_singles_in_Canada">Canadian singles lists by Wikipedia contributors</a>.
Each annual list links to its contributor history. We selected RPM rows, expanded repeated cells, normalized text and matched dates.
The adapted index and tables are shared under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></section>
<section><h2>More from the RPM archive</h2>{nav(slug)}</section></main>
<footer>By Jeffrey Dyer <a href="../../">Look up any chart date</a><a href="https://coolcode.ca/">CoolCode.ca</a></footer></body></html>"""
        folder = directory/slug
        folder.mkdir()
        (folder/'index.html').write_text(html,encoding='utf-8')
    page = stage/'index.html'
    original = page.read_text(encoding='utf-8')
    if '<!-- rpm-guides -->' not in original:
        raise ValueError('Missing RPM guides section')
    page.write_text(original.replace('<!-- rpm-guides -->', nav()),encoding='utf-8')
