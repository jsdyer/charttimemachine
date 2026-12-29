import json, unittest
from pathlib import Path


class Data(unittest.TestCase):
    def test_viewers(self):
        p = Path(__file__).resolve().parents[1]
        cfg = json.loads((p / "scripts/selection.json").read_text())
        data = json.loads((p / "web/data/records.json").read_text())
        ids = [key for page in cfg["pages"].values() for key in page["ids"]]
        self.assertCountEqual(ids, [r["id"] for r in data["records"]])
        self.assertEqual(len(set(ids)), len(ids))
        self.assertEqual(cfg["checked"], data["checked"])
        self.assertIn(
            json.loads((p / "web/data/settings.json").read_text())["first"], ids
        )
        for r in data["records"]:
            self.assertTrue(r["title"] and r["audio"] and r["performer"] and r["label"])
            self.assertIn("IdNumber=" + r["id"] + "&", r["viewer"])
            self.assertIn("/oclc/" + r["id"], r["catalogue"])
