"""Builds app/i18n_en.json: a Spanish -> English map for every piece of kit text the app shows.

    python3 app/translate_data.py            # needs ANTHROPIC_API_KEY; run after build_data.py

Starts from i18n_seed.json (hand-written: questionnaire options, sectors, roles), keeps anything
already in i18n_en.json, and asks Claude to translate the rest in batches. Safe to re-run: it only
sends strings that are still missing. Like data.json, the output embeds the dataset, so it is gitignored.
"""
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODEL = os.environ.get("TRANSLATE_MODEL", "claude-haiku-5-5")
BATCH_CHARS = 12000

PERSON_FIELDS = ["city", "sector", "area", "role", "sen", "org", "edu", "bio", "sit", "sitd", "chan", "chal",
                 "seeks", "frus", "ideal", "pay", "mentor", "hiring", "inbox", "answers"]


def collect(data):
    out = set()

    def add(s):
        if isinstance(s, str) and s.strip() and re.search(r"[A-Za-zÀ-ÿ]", s):
            out.add(s)

    for p in data["people"]:
        for k in PERSON_FIELDS:
            add(p.get(k))
        for k in ("goals", "help"):
            for s in p.get(k, []):
                add(s)
        for h in p.get("hist", []):
            add(h.get("r"))
    for c in data["companies"].values():
        for k in ("d", "a", "s", "c"):
            add(c.get(k))
    for e in data["edges"]:
        for s in e[4:]:
            if isinstance(s, str) and "años juntos" not in s:
                add(s)
    return out


SYSTEM = """You translate Spanish survey text from Spanish professionals into natural, plain English.
Keep the speaker's tone (casual stays casual), keep first person, keep names of people, companies and cities unchanged.
Some strings are already in English or Catalan: translate Catalan to English, return English unchanged.
Return ONLY a JSON object mapping each input key to its English translation. No commentary."""


def ask(batch):
    body = {
        "model": MODEL,
        "max_tokens": 16000,
        "system": SYSTEM,
        "messages": [{"role": "user", "content": json.dumps({str(i): s for i, s in enumerate(batch)}, ensure_ascii=False)}],
    }
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=json.dumps(body).encode(),
        headers={"x-api-key": os.environ["ANTHROPIC_API_KEY"], "anthropic-version": "2023-06-01",
                 "content-type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=300) as r:
        msg = json.load(r)
    text = "".join(c.get("text", "") for c in msg["content"] if c["type"] == "text")
    text = text[text.find("{"): text.rfind("}") + 1]
    got = json.loads(text)
    return {batch[int(k)]: v for k, v in got.items() if k.isdigit() and int(k) < len(batch) and isinstance(v, str)}


def main():
    data = json.loads((HERE / "data.json").read_text())
    seed = {k: v for k, v in json.loads((HERE / "i18n_seed.json").read_text()).items() if not k.startswith("_")}
    out_path = HERE / "i18n_en.json"
    have = json.loads(out_path.read_text()) if out_path.exists() else {}
    have.update(seed)
    todo = sorted(s for s in collect(data) if s not in have)
    print(f"{len(have)} known, {len(todo)} to translate with {MODEL}")
    if todo and not os.environ.get("ANTHROPIC_API_KEY"):
        out_path.write_text(json.dumps(have, ensure_ascii=False, indent=0))
        sys.exit("ANTHROPIC_API_KEY is not set: wrote the hand-written part only.")

    batch, size = [], 0
    for s in todo + [None]:
        if s is not None and size + len(s) < BATCH_CHARS:
            batch.append(s); size += len(s); continue
        if batch:
            try:
                have.update(ask(batch))
            except Exception as err:  # keep going; a re-run picks up what is missing
                print("batch failed:", err)
            out_path.write_text(json.dumps(have, ensure_ascii=False, indent=0))
            print(f"  {len(have)} known")
        batch, size = ([s], len(s)) if s is not None else ([], 0)
    print(f"wrote {out_path.name}: {len(have)} strings")


if __name__ == "__main__":
    main()
