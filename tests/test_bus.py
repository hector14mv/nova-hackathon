"""Tests for tools/bus.py against an in-memory GitHub; no network, no gh."""
import io
import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import bus  # noqa: E402


class FakeGitHub:
    def __init__(self, me="alice", repo="team/repo", issue=1):
        self.repo, self.issue, self.me = repo, issue, me
        self.store, self.next_id, self.body = [], 100, ""
        self.t = datetime(2026, 12, 11, 18, 0, tzinfo=timezone.utc)

    def login(self):
        return self.me

    def add(self, body, user):
        self.next_id += 1
        self.t += timedelta(seconds=1)
        c = {"id": self.next_id, "created_at": bus.iso(self.t), "body": body, "html_url": f"u/{self.next_id}", "user": user}
        self.store.append(c)
        return c

    def comments(self, since=None):
        return [c for c in self.store if since is None or c["created_at"] >= since]

    def post(self, body):
        return self.add(body, self.me)

    def set_issue_body(self, body):
        self.body = body


def make_bus(gh, session="alice-mac-api", out=None):
    state = Path(tempfile.mkdtemp())
    def sleep(seconds):   # the fake clock moves only when the bus sleeps, so timeouts end
        gh.t += timedelta(seconds=seconds)
    return bus.Bus(gh, session, state=state, sleep=sleep, now=lambda: gh.t, out=out or (lambda *a: None))


class TestConfig(unittest.TestCase):
    def test_load_config_reads_members_and_issue(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "team.json"
            p.write_text(json.dumps({"bus_issue": 7, "members": {"Ana": "ana-gh"}}))
            self.assertEqual(bus.load_config(p), {"bus_issue": 7, "members": {"ana": "ana-gh"}})

    def test_missing_config_is_empty_team_issue_one(self):
        self.assertEqual(bus.load_config(Path("/nonexistent/team.json")), {"bus_issue": 1, "members": {}})


class TestResolve(unittest.TestCase):
    def setUp(self):
        self.saved = dict(bus.TEAM)
        bus.TEAM.clear()
        bus.TEAM.update({"ana": "ana-gh"})

    def tearDown(self):
        bus.TEAM.clear()
        bus.TEAM.update(self.saved)

    def test_short_name_login_and_all(self):
        self.assertEqual(bus.resolve(["ana"]), ["ana-gh"])
        self.assertEqual(bus.resolve(["all"]), ["all"])
        self.assertEqual(bus.resolve([]), ["all"])

    def test_unknown_name_is_taken_as_login(self):
        self.assertEqual(bus.resolve(["@new-mate"]), ["new-mate"])

    def test_invalid_login_is_refused(self):
        with self.assertRaises(ValueError):
            bus.resolve(["not a login!"])


class TestMessages(unittest.TestCase):
    def test_format_parse_roundtrip(self):
        body = bus.format_body("ask", "hello", ["bob"], "alice-mac-api", reply_to=5)
        m = bus.parse({"id": 1, "user": "alice", "created_at": "2026-12-11T18:00:00Z", "body": body})
        self.assertEqual((m["kind"], m["to"], m["session"], m["reply_to"], m["text"], m["human"]),
                         ("ask", ["bob"], "alice-mac-api", 5, "hello", False))

    def test_sender_is_the_comment_author_not_the_body(self):
        body = bus.format_body("info", "hi", ["all"], "spoof")
        m = bus.parse({"id": 1, "user": "mallory", "created_at": "2026-12-11T18:00:00Z", "body": body})
        self.assertEqual(m["from"], "mallory")

    def test_human_comment_goes_to_mentioned_team_logins(self):
        saved = dict(bus.TEAM)
        bus.TEAM.update({"ana": "ana-gh"})
        try:
            m = bus.parse({"id": 1, "user": "bob", "created_at": "2026-12-11T18:00:00Z", "body": "@ana-gh look"})
            self.assertEqual(m["to"], ["ana-gh"])
            self.assertTrue(m["human"])
        finally:
            bus.TEAM.clear()
            bus.TEAM.update(saved)

    def test_signed(self):
        self.assertEqual(bus.signed("x", "API", "a-m-api"), "FROM: API (a-m-api)\nx")
        self.assertEqual(bus.signed("FROM: me\nx", "API", "s"), "FROM: me\nx")


class TestWait(unittest.TestCase):
    def test_wakes_on_message_for_me_and_moves_cursor(self):
        gh = FakeGitHub(me="alice")
        out = []
        b = make_bus(gh, out=lambda s: out.append(s))
        gh.add(bus.format_body("info", "for bob only", ["bob"], "carol-x"), "carol")
        gh.add(bus.format_body("info", "for everyone", ["all"], "carol-x"), "carol")
        self.assertEqual(b.wait(timeout=60), 0)
        self.assertIn("for everyone", "\n".join(out))
        self.assertNotIn("for bob only", "\n".join(out))
        self.assertEqual(b.cursor()["id"], gh.store[-1]["id"])
        self.assertEqual(b.wait(timeout=0.001), 3)   # nothing new after the cursor

    def test_own_posts_do_not_wake_the_same_session(self):
        gh = FakeGitHub(me="alice")
        b = make_bus(gh)
        b.post("info", "mine", ["all"])
        self.assertEqual(b.wait(timeout=0.001), 3)


class TestClaims(unittest.TestCase):
    def test_claim_conflict_and_release(self):
        gh = FakeGitHub(me="alice")
        a = make_bus(gh)
        self.assertEqual(a.claim("data-model", note="schema"), 0)
        self.assertIn("data-model", gh.body)
        gh.me = "bob"
        b = make_bus(gh, session="bob-mac-ui")
        self.assertEqual(b.claim("data-model"), 4)
        self.assertEqual(b.release("data-model"), 4)
        gh.me = "alice"
        self.assertEqual(a.release("data-model"), 0)
        gh.me = "bob"
        self.assertEqual(b.claim("data-model"), 0)

    def test_first_claim_wins_the_race(self):
        msgs = [
            {"id": 1, "from": "alice", "kind": "claim", "what": "ui", "human": False, "at": "t"},
            {"id": 2, "from": "bob", "kind": "claim", "what": "ui", "human": False, "at": "t"},
        ]
        board, lost = bus.replay_claims(msgs)
        self.assertEqual(board["ui"]["from"], "alice")
        self.assertEqual(lost, {2: "alice"})


class TestCli(unittest.TestCase):
    def test_write_without_session_is_refused(self):
        import os
        env = os.environ.pop("TEAM_BUS_SESSION", None)
        err = io.StringIO()
        old = sys.stderr
        sys.stderr = err
        try:
            self.assertEqual(bus.main(["--repo", "x/y", "post", "hi"]), 2)
        finally:
            sys.stderr = old
            if env is not None:
                os.environ["TEAM_BUS_SESSION"] = env
        self.assertIn("session name", err.getvalue())


if __name__ == "__main__":
    unittest.main()
