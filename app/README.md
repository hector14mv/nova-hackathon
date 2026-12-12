# Real Connections (app)

Networking prototype on the organisers' data kit. One page, no build step:

| Tab | What it does |
|---|---|
| 1 Reach (core) | You panel, ego-network graph (tie strength, hidden ex-colleague ties), warmest path to a company vs the shortest route, double opt-in intro (message to the intermediary + forwardable note), "worth meeting", reach strip before → after hidden ties. |
| 2 Twins | Career twins: people who started where you are and now do what you want (work history), and a give-first intro that opens with their own goal (P10) and your offer (P22). |
| 3 Match · 4 Events · 5 Local | Mutual opt-in matching, a small hiring night, referral circles for freelancers. |
| Why | Problem, measured kit numbers, the model and its assumptions. |

Design references: graph mockup and "First Rung" idea demo (Claude design canvases, owner Paula).

## Run

```bash
python3 app/build_data.py /path/to/kit_hackathon_networking   # writes app/data.json (gitignored: it embeds the dataset)
python3 app/translate_data.py                                  # optional: writes app/i18n_en.json (English for the kit text)
cd app && python3 -m http.server 8000                          # http://localhost:8000
```

### English / Spanish

The header has an **EN / ES** switch (English by default, remembered in the browser). Logic always runs on the
kit's Spanish values; only what is shown changes.

- UI text: written in English; `i18n_ui.js` holds the Spanish version.
- Kit text: `i18n_seed.json` (committed) translates the questionnaire options, sectors and current roles by hand.
  `python3 app/translate_data.py` adds every free-text answer, company and job title with Claude
  (`claude-haiku-5-5`, needs `ANTHROPIC_API_KEY`, about 3,000 strings, re-runnable) and writes `app/i18n_en.json`
  (gitignored like `data.json`). Without it, free-text answers stay in Spanish in EN mode.
- Message drafts follow the switch: English templates, and Claude writes in English in EN mode.

Without an API key, messages come from templates. With `ANTHROPIC_API_KEY` set in Vercel, `api/write.js` drafts them with Claude Haiku (`claude-haiku-5-5`).

## Deploy (Vercel)

```bash
cd app && npx vercel deploy --prod --yes
```

`data.json` must exist locally before deploying; the deployed page serves it publicly, so only deploy where the organisers allow it.

## Model (weights are assumptions, in `build_data.py`)

- Tie strength = closeness + would-ask-for-help + recency + type, clipped to [0.05, 0.95]. Hidden ties: same company, overlapping dates, not declared, 0.10–0.45.
- Warmest path = max product of strengths (Dijkstra on −log s), up to 4 steps. Reach = people within 3 steps with chain > 0.15.
- Twins = cosine similarity of (my education + current role) vs (their education + first job), and (what I want) vs (their current role + company).
