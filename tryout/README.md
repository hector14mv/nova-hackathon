# Tryout

Two connected platforms in one page:

- **Company** (`#company`): paste a job description, publish the challenge, review submissions, reply to everyone, talk to the people you want to meet.
- **Candidate** (`#candidate`): challenges that fit a profile, submission with video or written answers, replies, people who solved the same.
- **Both side by side** (`#both`, from 900 px): for demos.

A candidate is only a bib number until they accept to meet the company.

## The challenge

A company pastes or uploads a job description and gets a hiring challenge as two zip files:

- **Candidates**: instructions, submission template and materials (dataset, brief, screens or runnable code). No answers.
- **Company**: marking guide, solution, clean data and the candidate zip, ready to forward.

Prototype built at the Claude Community × Nova Hackathon, December 2026.

## How it works

| File | What it does |
| --- | --- |
| `src/engine.js` | Prompts, validation of Claude's answers, dataset generator, code check, zip files |
| `src/examples.js` | Four ready-made challenges that work without Claude. Three start from public postings at Karumi, Prosper AI and Shakers, read on 2026-12-12. These companies do not take part and every example is marked unofficial |
| `src/page.html` | Page shell and styles |
| `src/app/` | The interface, Spanish and English: text, sample data, shared store, company, candidate. `build.mjs` joins them in file name order |
| `api/claude.js` | Calls the Claude API (`claude-opus-5-5`). Builds the prompts itself, so it is not an open proxy |
| `build.mjs` | Puts everything in `public/index.html`. The same file works as a Claude artifact |

Claude only describes a dataset. The page generates the rows, plants the causes, strengthens them until they can be measured, and computes the answer key. For engineering roles the page runs the tests: they must fail with the starting code and pass with the solution. If not, Claude corrects the code once.

## Run it

```
npm install
npm test
ANTHROPIC_API_KEY=... npm run dev
```

To deploy on Vercel, import the project and set `ANTHROPIC_API_KEY`. Set a spend limit in the Claude Console: the limit per person in `api/claude.js` lives in memory and only slows abuse down.

## Where data lives

Roles and submissions go through `src/app/4-store.js`. As a Claude artifact they are shared through its `db` capability, so a role published on a laptop shows up on a phone. On the web version they stay in the browser and sync between tabs. Profiles and videos never leave the browser.

## Not built yet

Accounts and permissions. Anyone who can open the artifact can read the shared data, marking guides included, and anyone who can edit it can act as any company. Do not use it with real candidates.
