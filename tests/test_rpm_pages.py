from html import unescape
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import parse_qs

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build
from rpm_pages import TITLES, holiday, identity, read_index, returns, runs


class TestRPMGuides(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = read_index(ROOT / "web/data/charts.json")
        cls.groups = runs(cls.rows)
        build()

    def test_alternate_sources_and_exact_chart_links(self):
        dist = ROOT / "dist"
        home = (dist / "index.html").read_text()
        titles, descriptions = set(), set()
        allow = {row[0] for row in self.rows}
        records = {str(n) for row in self.rows for n in row[3]}
        for slug in TITLES:
            text = (dist / "rpm" / slug / "index.html").read_text()
            self.assertEqual(text.count("<h1>"), 1)
            self.assertEqual(text.count('rel="canonical"'), 1)
            self.assertIn(f'rel="canonical" href="https://coolcode.ca/charttimemachine/rpm/{slug}/"', text)
            self.assertEqual(text.count("/assets/tool-"), 1)
            self.assertIn('href="../../mark.svg"', text)
            self.assertIn(f'href="./rpm/{slug}/"', home)
            self.assertIn('href="../../"', text)
            self.assertIn("CC BY-SA 4.0", text)
            if slug == "longest-number-one-runs":
                self.assertIn('href="https://en.wikipedia.org/wiki/List_of_number-one_singles_of_1981_(Canada)">1981 annual list', text)
            for peer in TITLES.keys() - {slug}:
                self.assertIn(f'href="../{peer}/"', text)
            titles.add(re.search(r'<title>([^<]+)</title>', text)[1])
            descriptions.add(re.search(r'name="description" content="([^"]+)"', text)[1])
            params = re.findall(r'href="../../#([^"]+)"', unescape(text))
            self.assertGreater(len(params), 10)
            for query in params:
                selected = parse_qs(query)
                self.assertIn(selected['date'][0], allow)
                if 'other' in selected:
                    self.assertIn(selected['other'][0], allow)
            self.assertTrue(set(re.findall('IdNumber=([0-9]+)', text)) <= records)
        self.assertEqual(len(titles), 4)
        self.assertEqual(len(descriptions), 4)

    def test_holiday_dates_end_in_1999(self):
        found = holiday(self.rows)
        self.assertEqual([y for y, _, _ in found], list(range(1964, 2000)))
        self.assertEqual(sum(bool(r[3]) for _,r,_ in found), 31)
        self.assertEqual(sum(not lag for _,_,lag in found), 5)
        for year, row, gap in found:
            self.assertEqual(row, max(r for r in self.rows if r[0] <= f'{year}-12-25'))

    def test_return_requires_intervening_song_and_same_credit(self):
        groups = runs([("1","A","a"),("3","A","a"),("4","A","b"),("5","A","a"),("6","B","a"),("7","A","a")])
        earlier, later = list(returns(groups))
        self.assertEqual(earlier[0],groups[0])
        self.assertEqual(len(earlier[0]),2)
        self.assertEqual(later[0],earlier[2])
        self.assertEqual(len(list(returns(self.groups))),21)
        torn = next(item for item in returns(self.groups) if item[0][0][1] == 'Torn')
        self.assertEqual([len(group) for group in torn], [9,1,3])
        self.assertEqual(torn[1][0][0][1], 'The Way')

    def test_longest_runs_and_bryan_adams(self):
        leader = max(self.groups,key=len)
        self.assertEqual((identity(leader[0]),len(leader),sum(bool(row[3]) for row in leader)),
                         (('Stars on 45 Medley','Stars on 45'),12,5))
        matched = max((group for group in self.groups if all(r[3] for r in group)),key=len)
        self.assertEqual((matched[0][2],len(matched)),('Lou Bega',11))
        artist = [r for r in self.rows if "Bryan Adams" in r[2]]
        self.assertEqual((len({r[1] for r in artist}), len(artist)),(10,37))

    def test_unsafe_records_and_out_of_order_dates_fail(self):
        with TemporaryDirectory() as folder:
            p = Path(folder) / 'charts.json'
            for change in ('swap','id'):
                rows = [[*self.rows[0]], [*self.rows[1]], [*self.rows[2]], [*self.rows[-1]]]
                if change == 'swap':
                    rows[1], rows[2] = rows[2], rows[1]
                else:
                    rows[1][-1] = ['1" bad="1']
                p.write_text(json.dumps(rows))
                with self.assertRaises(ValueError):
                    read_index(p)
