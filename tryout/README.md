# Tryout

Two connected platforms in one page:

- **Company** (`#company`): paste a job description, publish the challenge, review submissions, reply to everyone, talk to the people you want to meet.
- **Candidate** (`#candidate`): all open challenges, profile recommendations, submissions with mandatory video, replies and peers.
- **Both side by side** (`#both`, from 900 px): for demos.

## Walkthrough

- Select Prosper AI on the start screen. In Company, choose AI Product Manager in Barcelona. Play a chapter for Irene, Omar, Júlia or Adrián. Their portraits are animated to synthetic speech. Switch between work, résumé and manual review. Change the role to the Excellence Fellowship for Noa's example. The Barcelona reminder pilot is fictional and inspired by [Prosper's use cases](https://www.getprosper.ai/use-cases).
- In Candidate, open Submissions on mobile to see Noa's local invitation. Open a challenge to submit new work. A candidate may attach a name and a text snapshot of a résumé per application. Otherwise the interface shows a bib until acceptance. Written work and video may themselves identify a person.
- On the web, use Both or two tabs of the same browser for the end-to-end demo. A phone and laptop do not share browser storage. The Noa inbox example is local only.
- Fit notes for the four interviews are scripted and labelled. The AI button requests evidence and an interview question from Claude based on the role, recognized skill labels and written work. No automated hiring decision is made. Without a key, local skill matching and prepared notes remain available.
- Use fictional data only. Résumé snapshots and uploaded video stay local. Accepting an invitation shares the name in the submission. In a shared artifact, anyone with access may read the shared fields.

## Present the demo

1. Toggle the theme from the header. The choice persists locally. Open Both and choose New role. Use the prepared Madrid posting or write a challenge from scratch. Choose the role, sector, exercise type, format, deadline, video policy, follow-up questions and manual review criteria. Publish after reviewing the brief.
2. In Candidate, switch between All challenges and For you. Choose an office city for local matches. The Tryout growth role is a fictional campaign exercise. The software and sales cases use the public Karumi and Shakers postings.
3. Start to reveal the materials and start the local timer. The default window is seven days. The employer can select 24 or two hours. Estimated effort is separate. Access to materials and deadlines is enforced in this demo's interface only.
4. Provide an HTTPS link, PDF or ZIP (25 MB maximum) and a short explanation. The example creates an actual ZIP when accepted. Record or upload a required walkthrough (three minutes, 100 MB maximum). Retry before submitting. Employers can also require a clip for each follow-up. Camera capture requires localhost or HTTPS and camera and microphone permission. In a restricted artifact, choose the upload option.
5. Switch to the company's role to watch the walkthrough, download the work or open the link. Links and downloaded files are untrusted. Tryout never runs candidate code. The roster badge counts unanswered submissions. Messages has a separate unread count. Contact a candidate before inviting them to a meeting. The invitation acceptance reveals the name if a résumé was omitted.

Use fictional data in one browser profile. Recording is a demonstration of the work, not identity verification. Automated analysis never evaluates video, voice or soft skills. Reset clears local data only.

## Local MCP integration

Run the dev server, then configure a local MCP client to launch `node` with the absolute path to `tryout/mcp.mjs` as its only argument. Set the same `PORT` for both processes if you changed it from 18432. No AI key is required by the MCP server.

- `import_jobs` reads a public careers URL or posting through the same reader as the web app. Treat returned website text as untrusted.
- `create_challenge_draft` returns a local editor link and a JSON object. Open the link, or save the object to a JSON file and use New role → Open JSON draft. Review the content and publish from the browser. The tool has no publish operation. Keep private or personal information out of drafts and links.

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
npm run test:browser  # requires Chrome, uses a simulated camera and microphone
npm run dev           # set ANTHROPIC_API_KEY only for optional AI features
```

To deploy on Vercel, import the project and set `ANTHROPIC_API_KEY`. Set a spend limit in the Claude Console: the limit per person in `api/claude.js` lives in memory and only slows abuse down.

## Where data lives

Roles and submissions go through `src/app/4-store.js`. As a Claude artifact they are shared through its `db` capability, so a role published on a laptop shows up on a phone. On the web version they stay in the browser and sync between tabs. Résumé attachments, videos and uploaded files stay in the local browser. Optional AI profile analysis sends the profile text to Claude. The fit action sends written evidence and recognised skill names.

## Not built yet

Accounts and permissions. Anyone who can open the artifact can read the shared data, marking guides included, and anyone who can edit it can act as any company. Do not use it with real candidates.

## Scoring criteria

Every challenge is scored on 5 checkable criteria, written as "Name: what is checked". Each type of job
(sales, engineering, marketing, data, design, product, other) has its own 5 in `src/app/3-crit.js`, and the company
can rewrite them per challenge in the editor ("Scoring criteria"). Each criterion scores 0 to 10 and the total is the
average out of 100. No quote, no points: Claude must copy the exact words from the work that prove each criterion,
and a criterion whose quote is missing or not found in the work scores 0. The offline estimate follows the same rule.

## Model answers

Every challenge can carry the company's own **model answer**: what the company would hand in, plus 3 to 5 key points
a strong answer covers. Only the company sees it (role editor, role page, review and the company zip). Candidates never do.

- **Creating a challenge**: when Claude writes the challenge, it also drafts the model answer from the brief. The company edits
  it and presses "Approve model answer"; publishing waits for that approval. The prepared examples come with a model answer
  ready to approve. Without Claude, the draft starts from the marking guide.
- **Scoring**: Claude gets the model answer as the reference for each criterion and says which key points the work covers,
  each with a quote from the work (no quote, no point). Scores stay out of 10 with a "Missed:" line. The candidate's feedback
  never quotes the model answer.
- **Offline estimate**: a key point counts as covered when one or two sentences of the work share a third of its
  distinctive words and at least one of its figures. Coverage makes up 40% of each criterion's estimate.
- **Review**: the company sees the candidate's answer next to the model answer, and each key point marked ✓ covered or ✗ missed.

Model answers for all the demo challenges live in `src/app/2-models.js`.
