"""Recheck the hand-picked LAC records and their archive viewers. Never fetch media."""

import argparse, json, re, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
BASE = "https://recherche-collection-search.bac-lac.gc.ca/eng/Home/"


def extract(item, viewer):
    key = item["id"].split("-")[-1]
    if not key.isdigit():
        raise ValueError("Expected an OCLC number")
    h = item.select_one("h3")
    for icon in h.select("i"):
        icon.decompose()
    title = h.get_text(" ", strip=True)

    def field(x):
        tag = item.select_one("dd[id^=dd-" + x + "-]")
        return " · ".join(tag.stripped_strings).rstrip(".") if tag else ""

    year = field("releaseyear")
    resources = {
        urlsplit(x["data-download-url"]).path.lower().split(".")[-1]
        for x in viewer.select("[data-download-url]")
    }
    if (
        "mp3" not in resources
        or not title
        or not year.isdigit()
        or not field("performerheading")
        or not field("genericlabel")
    ):
        raise ValueError("Review archive listing " + key)
    if not viewer.title or viewer.title.get_text(strip=True) != title:
        raise ValueError("Review viewer title " + key)
    return dict(
        id=key,
        title=title,
        year=int(year),
        performer=field("performerheading"),
        composer=field("composerheading"),
        label=field("genericlabel"),
        audio=True,
        image=bool({"jpg", "jpeg", "png"} & resources),
        viewer=BASE + "Preservica?IdNumber=" + key + "&pId=&app=vg",
        catalogue="https://bac-lac.on.worldcat.org/oclc/" + key + "?lang=en",
    )


def build(cfg, read):
    rows = []
    for name, page in cfg["pages"].items():
        doc = read(name, page["url"])
        for key in page["ids"]:
            item = doc.find(id="jq-record-vg-" + key)
            if not item:
                raise ValueError("Review moved record " + key + " in " + name)
            rows.append(
                extract(
                    item,
                    read(
                        "readers/" + key,
                        BASE + "Preservica?IdNumber=" + key + "&pId=&app=vg",
                    ),
                )
            )
    if not rows or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Empty or duplicate selection")
    return dict(
        checked=cfg["checked"],
        records=sorted(rows, key=lambda r: (r["year"], r["title"])),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path)
    folder = parser.parse_args().folder

    def read(name, url):
        if folder:
            raw = (folder / name).read_bytes()
        else:
            time.sleep(0.45)
            with urlopen(
                Request(
                    url,
                    headers={
                        "User-Agent": "CoolCode.ca Canadian 78s (+https://coolcode.ca/canadian78s/)"
                    },
                ),
                timeout=90,
            ) as r:
                raw = r.read()
        return BeautifulSoup(raw.decode("utf-8-sig"), "html.parser")

    data = build(json.loads((root / "scripts/selection.json").read_text()), read)
    (root / "web/data/records.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    )
