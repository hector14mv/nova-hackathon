# Tryout

Two connected platforms in one page:

- **Company** (`#company`): paste a job description, publish the challenge, review submissions, reply to everyone, talk to the people you want to meet.
- **Candidate** (`#candidate`): challenges that fit a profile, submission with video or written answers, replies, people who solved the same.
- **Both side by side** (`#both`, from 900 px): for demos.

## Walkthrough

- Select Prosper AI on the start screen. In Company, choose AI Product Manager in Barcelona. Play a chapter for Irene, Omar or Júlia. Their portraits are animated to synthetic speech. Switch between work, résumé and manual review. Change the role to the Excellence Fellowship for Noa's example. The Barcelona reminder pilot is fictional and inspired by [Prosper's use cases](https://www.getprosper.ai/use-cases).
- In Candidate, open Submissions on mobile to see Noa's local invitation. Open a challenge to submit new work. A candidate may attach a name and a text snapshot of a résumé per application. Otherwise the interface shows a bib until acceptance. Written work and video may themselves identify a person.
- On the web, use Both or two tabs of the same browser for the end-to-end demo. A phone and laptop do not share browser storage. The Noa inbox example is local only.
- Fit notes for the three interviews are scripted and labelled. The AI button requests evidence and an interview question from Claude based on the role, recognized skill labels and written work. No automated hiring decision is made. Without a key, local skill matching and prepared notes remain available.
- Use fictional data only. Résumé snapshots and uploaded video stay local. Accepting an invitation shares the name in the submission. In a shared artifact, anyone with access may read the shared fields.

## Import a job

In New role, paste [Prosper Careers](https://www.getprosper.ai/careers), filter by Madrid and select AI Product Manager. Review the posting and use the prepared exercise, write your own, or generate one with Claude. The original posting, company website and editable summary travel with the published challenge. The employer is not part of this demo.

The web server supports public HTTPS pages with job links or JobPosting structured data, embedded boards and direct Ashby, Greenhouse and Lever postings. The reader does not run scripts, authenticate or bypass access controls. Verify the title and company before publishing. If a listing cannot be read, paste the description. The standalone artifact uses prepared examples and manual text instead of the server reader.

Upload a fictional résumé in Profile for local skill matching. Claude analysis is optional. A match explains shared interests and skills, not eligibility or seniority.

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
| `src/page.html`, `src/workspace.css` | Page shell and styles |
| `src/interviews.json`, `src/app/5-levels.js` | Embedded demo MP3s and 25 Hz speech envelopes, keyed by bib, language and chapter |
| `src/app/` | The interface, Spanish and English: text, sample data, shared store, company, candidate. `build.mjs` joins them in file name order |
| `api/job.js`, `src/careers.js` | Provider adapters, HTTPS page reader and vacancy extraction |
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
