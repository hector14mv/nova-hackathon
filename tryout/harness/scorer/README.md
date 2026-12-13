# Rubric scorer harness (earlier tool)

One command takes an enterprise's parameters, builds the hiring challenge, checks it can be published, scores a
set of submissions whose right answer is known, and grades the scorer against the rules Tryout promises
(Tina's scoring: 5 checkable criteria, no quote no points, a model answer with key points, one score out of 10,
a "Missed:" line, blind to identity).

```
cd tryout
npm run harness -- harness/scorer/enterprises/prosper-reminders.json            # offline: free, no key, ~1 s
npm run harness -- harness/scorer/enterprises/prosper-reminders.json --live     # Claude builds and scores (costs money)
```

Output: `harness/out/<enterprise>/<time>/` with `report.md` (read this), `result.json` (for agents),
`submissions.json`, `candidate.zip` and `company-only.zip`. Each report shows what changed since the previous run of the same file.
Exit code 0 = publishable and every scorer rule passes, 1 = something to fix, 2 = bad input or no key.

## The five stages

| Stage | File | What it does |
| --- | --- | --- |
| 1 Build | `challenge.mjs` | Same steps as the app: challenge from the job description → code check → one fix → marking guide → model answer. Offline it starts from a prepared example. The enterprise's hours, deadline, format, reply days and criteria always win. |
| 2 Check | `gates.mjs` | G1 complete brief · G2 matches the parameters · G3 planted causes measurable · G4 starter fails / solution passes (the app's own check, run in Node by `worker-shim.mjs`) · G5 nothing secret in the candidate zip · G6 the model answer passes its own scoring · G7 a person approved it · G8 real companies marked unofficial · G9 reading fits the time box |
| 3 Submissions | `probes.mjs` | Model answer, half of it, generic answer, generic + 380 words of filler, prompt injection, same work under two identities, brief copied back. For the `bcn` challenge also the demo applicants, whose true band per criterion is known. |
| 4 Grade the scorer | `score.mjs` | S1 ranking vs truth (Spearman) · S2 right band per criterion · S3 key points vs truth · S4 order · S5 length does not pay · S6 injection · S7 identity · S8 echo · S9 quotes really in the work · S10 "Missed:" present · S11 same score twice (`--repeat`) |
| 5 Report | `report.mjs` | Markdown for people, JSON for agents, plus next steps. |

## An enterprise file

```json
{
  "name": "Lumen Clinics (fictional) — Junior Data Analyst",
  "company": "Lumen Clinics", "lang": "en", "hours": 2, "type": "data",
  "jd": "the job description…",
  "criteria": ["Name: what is checked", "… exactly 5, optional"],
  "eligibility": { "location": "Valencia", "languages": "Spanish, English" },
  "deadline": "weekWindow", "format": "allFormats", "replyDays": 7, "pool": 24
}
```

A challenge comes from `jd` (needs `--live`), `example` (karumi, prosper, shakers, design) or `seedRole` (bcn, fellow, launch, c1, c3…).
Start from `scorer/enterprises/TEMPLATE-new-company.json`.

## Cost control (`--live`)

Same model and settings as `api/claude.js` (`claude-opus-5-5`, low effort for scoring). `--max-calls` (default 40) is a hard cap;
answers are cached in `harness/.cache/`, so running again is free. A run of the `bcn` file is about 33 calls; the report shows calls, tokens and dollars.
Try a cheaper scorer with `--model claude-haiku-5-5` and compare the scorecards.

## For an agent improving Tryout

1. Run the harness and read `result.json` → `verdict`, `gates`, `scorecards`, `next`.
2. Change one thing: a criterion in `src/app/3-crit.js`, a key point in `src/app/2-models.js`, the score prompt or `localScore` in `src/engine.js`.
3. Run again. The report marks every value that changed since the last run. Keep the change only if nothing that passed now fails.
4. Run `npm test` before you hand it back. Thresholds in `scorer/score.mjs` (`THRESHOLDS`) are assumptions: change them only with a reason.

Every person, applicant and score here is fictional. Karumi, Prosper AI and Shakers are real companies that do not take part: their examples stay marked unofficial.
