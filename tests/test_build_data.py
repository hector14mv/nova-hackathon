"""Tests for app/build_data.py on a tiny synthetic kit (tests/fixtures/make_kit.py); no real data needed."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def build():
    tmp = Path(tempfile.mkdtemp())
    subprocess.run([sys.executable, str(ROOT / "tests/fixtures/make_kit.py"), str(tmp)], check=True, capture_output=True)
    out = tmp / "data.json"
    subprocess.run([sys.executable, str(ROOT / "app/build_data.py"), str(tmp), str(out)], check=True, capture_output=True)
    return json.loads(out.read_text())


class BuildDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = build()
        cls.ids = [p["id"] for p in cls.d["people"]]

    def edge(self, a, b):
        ia, ib = self.ids.index(a), self.ids.index(b)
        for e in self.d["edges"]:
            if {e[0], e[1]} == {ia, ib}:
                return e
        return None

    def test_shape(self):
        self.assertEqual(self.d["meta"]["n"], 6)
        self.assertEqual(self.d["meta"]["declared"], 5)
        self.assertEqual(set(self.d["companies"]), {"E001", "E002", "E003"})
        self.assertEqual(len(self.d["sim"]), 6)

    def test_people_fields(self):
        ana = self.d["people"][0]
        self.assertEqual(ana["targets"], ["E003"])
        self.assertEqual(ana["goals"], ["Cambiar de sector", "Encontrar mentor/a"])
        self.assertEqual(ana["cur"], ["E001"])
        self.assertEqual(self.d["people"][4]["cur"], [], "a self-employed stint has no company id")

    def test_tie_strength_adds_up_and_clips(self):
        self.assertAlmostEqual(self.edge("R001", "R002")[2], 0.90)   # medium 0.5 + this month 0.15 + help yes 0.25
        self.assertAlmostEqual(self.edge("R002", "R003")[2], 0.95)   # 1.20 clipped to 0.95
        self.assertAlmostEqual(self.edge("R001", "R004")[2], 0.10)   # weak, 3+ years, no help, online only

    def test_breakdown_matches_strength_when_not_clipped(self):
        e = self.edge("R001", "R002")
        self.assertAlmostEqual(sum(v for _, v in e[8]), e[2], places=3)

    def test_all_strengths_in_range(self):
        for e in self.d["edges"]:
            self.assertGreaterEqual(e[2], 0.05)
            self.assertLessEqual(e[2], 0.95)

    def test_hidden_ex_colleague_tie_inferred(self):
        e = self.edge("R001", "R005")
        self.assertIsNotNone(e, "same company + overlapping dates should create a hidden tie")
        self.assertEqual(e[3], "i")
        self.assertTrue(0.10 <= e[2] <= 0.45)
        self.assertIn("Hospital Norte", e[5])

    def test_declared_pairs_are_not_duplicated_as_hidden(self):
        pairs = [frozenset(e[:2]) for e in self.d["edges"]]
        self.assertEqual(len(pairs), len(set(pairs)))

    def test_no_tie_without_overlap_or_declaration(self):
        self.assertIsNone(self.edge("R002", "R005"))

    def test_event_circles(self):
        ev = {p["id"]: p["ev"] for p in self.d["people"]}
        self.assertEqual(ev["R001"], ["Salud en Valencia"])
        self.assertEqual(ev["R005"], ["Salud en Valencia"])
        self.assertEqual(ev["R006"], ["Salud en Valencia"])
        self.assertEqual(ev["R002"], [], "friends-in-the-city ties are not event circles")
        c = self.d["circles"]["Salud en Valencia"]
        self.assertEqual((c["ties"], c["from"], c["to"]), (2, 2023, 2023))
        ids = self.ids
        self.assertEqual({frozenset(m[:2]) for m in c["met"]},
                         {frozenset({ids.index("R001"), ids.index("R006")}), frozenset({ids.index("R005"), ids.index("R006")})})


if __name__ == "__main__":
    unittest.main()
