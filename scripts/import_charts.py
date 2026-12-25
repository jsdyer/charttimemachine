from bs4 import BeautifulSoup as B
import re, csv, json, datetime as dt, collections
from pathlib import Path as P
import sys

folder = P(sys.argv[1])
pages = collections.defaultdict(list)
for r in csv.DictReader(open(folder / "rpm.csv")):
    if r["Display Chart type"] == "Top Singles" and not r["Notes"].startswith(
        "Duplicate of"
    ):
        pages[r["Date"]].append(int(r["Item Number"]))
out = {}
for y in range(1964, 2001):
    s = B(open(folder / f"w{y}").read(), "lxml")
    ts = [
        t
        for t in s.select("table")
        if len(t.select("tr")) > 24
        and "artist" in t.get_text(" ", strip=True)[:100].lower()
    ]
    t = ts[-1] if y == 1964 else ts[0]
    for node in t.select("sup,style,.sortkey,.mw-editsection"):
        node.decompose()
    rows = []
    carry = {}
    for tr in t.select("tr"):
        d = {k: v for k, (v, n) in carry.items()}
        carry = {k: (v, n - 1) for k, (v, n) in carry.items() if n > 1}
        i = 0
        for td in tr.select("th,td"):
            while i in d:
                i += 1
            v = (
                " ".join(td.get_text(" ", strip=True).split())
                .strip(" †‡*")
                .strip('"')
                .strip()
            )
            d[i] = v
            if int(td.get("rowspan", 1)) > 1:
                carry[i] = (v, int(td["rowspan"]) - 1)
            i += 1
        rows.append([d[k] for k in sorted(d)])
    print(y, rows[0], rows[1], rows[-1])
    out[str(y)] = rows

d = out.copy()
out = []
for y, rs in d.items():
    i = next(j for j, x in enumerate(rs[0]) if "date" in x.lower())
    for r in rs[1:]:
        if not r:
            continue
        date, song, artist = r[i : i + 3]
        try:
            date = (
                dt.datetime.strptime(
                    y + " " + date, "%Y %d %B" if date[0].isdigit() else "%Y %B %d"
                )
                .date()
                .isoformat()
            )
        except ValueError as e:
            raise ValueError((y, r)) from e
        song = song.replace("How Deep Is You Love", "How Deep Is Your Love")
        # Match the spelling on the July 6, 1968 singles page (LAC 4995).
        if date == "1968-07-06" and artist == "Merrillee Rush":
            artist = "Merrilee Rush"
        out.append([date, song, artist, pages.get(date, [])])
for r in out:
    r[1] = r[1].replace('"/"', "/")
if (
    not all(
        s and a and (i == 0 or d > out[i - 1][0])
        for i, (d, s, a, ids) in enumerate(out)
    )
    or len(out) < 1800
):
    raise ValueError("Incomplete or unordered source")
(P(__file__).resolve().parents[1] / "web/data/charts.json").write_text(
    "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in out) + "\n]\n"
)
