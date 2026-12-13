# Notes for coding agents: Tryout

Read `README.md` first. This folder contains the full app, server, integrations and tests.

## Run it

```
cd tryout
npm ci
npm run dev          # http://127.0.0.1:18432, set PORT to run two designs side by side
npm run build        # run again after every change in src/, then reload the page
npm test
```

It works without an API key, with a labelled prepared example in place of live generation: use an example job description and "Usar el que ya está preparado" / "Use the one already prepared".
Views: `#demo` (temporary guided walkthrough), `#company`, `#candidate`, `#both` (both platforms, from 900 px wide), and no hash for the start page.

## Redesigning it

Use the current `tryout-studio` branch and the walkthrough in `../BUILD_DAY.md`.

Free to change:

- All the CSS and the page shell in `src/page.html`: colours, type, layout, the blue court and the yellow bib.
- The HTML that the views return in `src/app/5-ui.js`, `6-company.js`, `7-candidate.js` and the start page in `8-main.js`.
- The drawings at the end of `src/app/2-data.js`.

Keep, because the behaviour hangs from it:

- `id`, `data-a`, `data-v`, `data-view`, `data-go`, `data-lang`, `data-s`, `data-e`, `data-m`, `data-say`, `data-vid`, `data-left` and `data-el` on the elements that carry them. Events and focus use them. They can move and look different.
- The three panes `#home`, `#co`, `#me` with class `pane`, each with its own scroll.
- `esc()` around every value that is not our own text. Shared data can be written by other people.
- `src/engine.js`, `src/examples.js`, `src/app/4-store.js`, `agents/` and `api/`: not part of a redesign.
- The output is one HTML file with no other local files. It also runs as a Claude artifact, where only Google Fonts, cdnjs, jsdelivr and unpkg load, images must be inline, and `alert`, `confirm` and camera access are blocked.

Rules of the product:

- Employers do not take part in the demo. Keep “Demo no oficial / Unofficial demo”, the source links and the footer visible. Use the bundled logos only to identify the postings. Never imply endorsement.
- State is never shown by colour alone: add a shape, a mark or a word.
- Every string is in Spanish and English, in `src/app/1-text.js`.
- Text contrast of at least 4.5:1, light and dark theme, visible keyboard focus, touch targets of 44 px.

## Before you call it done

Walk the whole loop in `#both`: create a role from the Prosper AI example, publish it, see it appear for the candidate as new,
submit an example, answer the three questions, reply as the company, accept as the candidate and send one more message.
Then check `#company` and `#candidate` at 390 px wide, in both languages, with no sideways scroll and no console errors.
Run `#demo` through the interview reply, restart it and check that normal browser data survives. Submitting work must not call `/api/claude`, and no CV may reach `/api/generate-tryout`.
After a change in `agents/`, also run `npm run agent` and `npm run test:live`. They call Claude and cost money, so they are not part of `npm test`.
