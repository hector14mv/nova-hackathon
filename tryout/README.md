# Tryout

Two connected platforms in one page:

- **Company** (`#company`): paste a job description, publish the challenge, review submissions, reply to everyone, talk to the people you want to meet.
- **Candidate** (`#candidate`): all open challenges, profile recommendations, submissions with mandatory video, feedback, a private portfolio and peers.
- **Both side by side** (`#both`, from 900 px): for demos.

## Walkthrough

See the [three-minute presentation](../BUILD_DAY.md) for a short path through both workspaces.

- Select Prosper AI on the start screen. In Company, choose AI Product Manager in Barcelona. The 100 fictional submissions include four recorded examples and 96 text fixtures for scoring. Filter by **With résumé** to see those four. Play a chapter for Irene, Omar, Júlia or Adrián. Their portraits are animated to synthetic speech. Switch between work, résumé and manual review. Change the role to the Excellence Fellowship for Noa's example. The Barcelona reminder pilot is fictional and inspired by [Prosper's use cases](https://www.getprosper.ai/use-cases).
- In Ranking, review the top three and expand a score to check the evidence. Shortlist a submission, filter to your list and open the review to compare the work with the company model answer. The leaderboard uses bib numbers before an invitation is accepted. A résumé or sample interview can identify someone in the full review.
- In Candidate, open Submissions on mobile to see Noa's local invitation. Open a challenge to submit new work. A candidate may attach a name and a text snapshot of a résumé per application. Otherwise the interface shows a bib until acceptance. Written work and video may themselves identify a person.
- On the web, use Both or two tabs of the same browser for the end-to-end demo. A phone and laptop do not share browser storage. The Noa inbox example is local only.
- Fit notes for the four interviews are scripted and labelled. The AI button requests evidence and an interview question from Claude based on the role, recognized skill labels and written work. No automated hiring decision is made. Without a key, local skill matching and prepared notes remain available.
- Use fictional data only. Résumé snapshots and uploaded video stay local. Accepting an invitation shares the name in the submission. In a shared artifact, anyone with access may read the shared fields.

## Completed examples

The local demo profile starts with five finished cases in **Submissions**. **Show examples** is also available in **Portfolio**. Candidates who register with their own CV start with these examples off. Switching them on or off does not change application records, published jobs, hiring counts or saved projects. Each example includes a narrated clip with a transcript, a ZIP, a decision, a lesson and fictional feedback. The original opening stays available. A case becomes a saved project only after the candidate explicitly saves a copy.

The sample text and data are in `src/app/3-completed.js`. The ten clips under `src/case-media` use the original portfolio artwork and local synthetic voices. The checked-in files work offline. To regenerate them on macOS, install Chrome and FFmpeg with ffprobe, enable the Mónica and Samantha voices, and run `node scripts/render-cases.mjs` before rebuilding.

## Registration and people

Enter from the landing page to register. Candidate registration starts with a CV file, pasted text or an explicit sample. Confirm or edit the name suggested from the CV header. Choose areas and hobbies, then optionally add X, LinkedIn and GitHub usernames or profile links. The CV is parsed in the browser. Keeping its text across visits is opt-in. Attaching it to a particular submission saves a separate local snapshot.

In **Profile**, review and edit the short bio, dated roles, education, skills and languages. The local parser looks for Spanish or English headings and readable text. Missing or unusual sections may need manual corrections. The About field never falls back to the full document. Editing these fields leaves the original résumé text intact. Opt in under **My résumé** to keep both the text and the extracted details across reloads. **All** and **For you** share search and filters. Saved challenges remain independent.

The public card is opt-in and editable under Profile. It contains only the display name, short description, professional interests, hobbies and optional social links. The People tab ranks cards by shared interests and hobbies, with one additional point for overlap in both groups. It shows shared interests and lets members exchange connection requests. Only accepted connections can chat. Self-reported cards are independent of identity checks. No application, decision, rating or CV is part of the directory.

Search People by name, location, role or interest. On desktop the selected profile stays beside the results. On a phone, tap a name to open the full profile and use the back button to return to the same scroll position. Fictional profiles include an introductory note and a conversation topic. Their [generated portraits](src/people-art.md) are embedded in the build. Live profiles use initials and their opt-in public fields.

Open **People → Map** or select **Show on map** on a profile. Hover over a person to highlight their neighbours, click to inspect mutual contacts, or follow a contact to open chat. Toggle shared interests to display affinities as dashed lines. Sample links are fictional and separate from the live network.

To demonstrate a mutual connection, use three browser profiles on the same server. Connect A to B and B to C. Both B and C must opt into map visibility when publishing their cards for A to see the B–C connection. This permission defaults to off. The server returns only accepted pairs with at least one endpoint directly connected to the viewer. Withdrawing either permission hides that pair on the next refresh.

For a solo demo, accept a sample request or use **Simulate acceptance** on a sent request. Mock profile social icons are illustrative. Sample conversations and requests persist in browser storage until reset. Simulated replies are scripted.

For a two-person demo, use separate browser profiles on the same dev server. Publish both cards, connect in People, accept under Requests, then message from Connected people. People refreshes every five seconds while open. Each browser holds a private bearer token. The dev server retains public cards, relationships and the last 100 messages per pair in the ignored local file `.tryout-network.json`. Editing a shared card renews its 24-hour lifetime. Withdrawal or expiry removes associated requests and conversations. The file is unencrypted, so use fictional data. Serverless instances only keep in-memory state. The standalone artifact supports sample contacts.

## Startup catalogue and saved challenges

The standalone build includes 18 additional job snapshots from nine startups, with original posting links, fictional exercises and bilingual submission materials. Availability may change. The companies have not commissioned these exercises. The catalogue survives a demo reset. All current postings have [bundled employer marks](src/logos/README.md), so the demo works offline. Imports reuse the matching company image when available. Unknown employers use an initial.

After registration, **For you** prioritises selected fields, matching résumé keywords and time fit. Outside selected fields, two overlapping skills are required. The reasons are shown on the card. On desktop the Explore heading, search and tabs stay in view when scrolling. **All** and **For you** open with filters expanded. You can collapse the filters without losing your selections. Bookmark from the list or detail view and open **Saved** to see the newest saves first. Saving does not start the timer. Saved IDs are private to the current browser and disappear on reset.

## Private portfolio

Open **Portfolio** in the candidate workspace. A completed submission is a source for an editable project. Use **Save to portfolio** after submitting or from **Submissions**, or pick an available submission in Portfolio. The local sample profile includes a fictional submission for a quick walkthrough.

The draft copies the project title, work description and a decision. Edit them, choose a cover colour and optionally add a lesson or an HTTPS link. Saving or removing a project leaves the original submission unchanged. Projects are kept in `tryout-portfolio` for the current browser profile. They are never published to People, sent to employers or synced across devices. Anyone with access to this browser profile can access this data. Resetting the demo also clears the portfolio.

**Export portfolio** lets the candidate select individual projects and add an optional signature. Review the preview before copying text, downloading a self-contained HTML page or using the browser's print dialog to save a PDF. Only the selected project fields and signature are included. Application links, CVs, video, attachments, feedback, ratings and status are not copied automatically. Review any private information typed into the project before sharing it. Copies already exported are independent of later edits or deletion.

## Verification

Registration creates a browser profile. Guests can browse and companies can prepare drafts. A candidate needs approval to start or resume, proceed to video and submit. Employers need approval for the specific company before publishing or reopening. After approval, return to the challenge or draft and explicitly start or publish.

- `npm run dev` runs the labelled simulation when no Didit configuration is present. In the standalone artifact this is also a simulation. In hosted environments the simulation requires explicit `TRYOUT_DEMO=1`. Partial provider credentials disable simulation and fail closed for missing settings.
- For a provider test, configure the variables in `.env.example` in a private `.env` and run `npm run build && node --env-file=.env dev.mjs`. Use separate published KYC and KYB workflow IDs, a random secret of at least 32 characters and the sandbox API key. Keep `DIDIT_ENVIRONMENT=sandbox`. Use only provider test data.
- The API creates a [hosted session](https://docs.didit.me/sessions-api/create-session) with an opaque reference and a signed HttpOnly browser cookie. Open the hosted page, then return and check the [server-side decision](https://docs.didit.me/sessions-api/retrieve-session). Browser redirects cannot grant approval. Only matching approved decisions in the configured environment qualify. A [business workflow](https://docs.didit.me/business-verification/quickstart) also needs matching registered company details. Missing or unfamiliar registry data blocks publication. Verify the registry field mapping and representative authority requirements with your own workflow before considering live use.
- These gates protect the normal demo flow. Production needs authenticated accounts, durable server-side authorisation for every write, verified business representative permissions, controlled session creation and protected persistent storage. Do not expose a live provider key on a public demo. Automated tests mock provider replies and never create billable sessions.

## Present the demo

1. Toggle the theme from the header. The choice persists locally. Open Both and choose New role. Use the prepared Madrid posting or write a challenge from scratch. Choose the role, sector, exercise type, format, deadline, video policy, follow-up questions and manual review criteria. Review the brief and approve the model answer on prepared examples. Complete employer registration and simulate verification before publishing.
2. In Candidate, switch between All challenges and For you. Choose an office city for local matches. The Tryout growth role is a fictional campaign exercise. The software and sales cases use the public Karumi and Shakers postings.
3. Complete the candidate profile and simulate approval. Start to reveal the materials and start the local timer. The default window is seven days. The employer can select 24 or two hours. Estimated effort is separate. Access to materials and deadlines is enforced in this demo's interface only.
4. Provide an HTTPS link, PDF or ZIP (25 MB maximum) and a short explanation. The example creates an actual ZIP when accepted. Record or upload a required walkthrough (three minutes, 100 MB maximum). Retry before submitting. Employers can also require a clip for each follow-up. Camera capture requires localhost or HTTPS and camera and microphone permission. In a restricted artifact, choose the upload option.
5. Compare the engineering format (repository, live demo, test instructions and architecture decision) with the GTM format (buyer, outreach or channel budget and success metric). Open PDFs directly or download files. Switch to the company's role to watch the walkthrough, download the work or open the link. Links and downloaded files are untrusted. Tryout never runs candidate code. The roster badge counts unanswered submissions. Messages has a separate unread count. Contact a candidate before inviting them to a meeting. The invitation acceptance reveals the name if a résumé was omitted.

Use fictional data in one browser profile. Recording is a demonstration of the work, not identity verification. Automated analysis never evaluates video, voice or soft skills. Reset clears local data only.

## Local MCP integration

Use a local MCP client that can launch a standard input/output (stdio) server. Tryout needs Node 22 or later. No AI API key is required for these tools.

1. In `tryout/`, run `npm ci`, then `npm run dev`. Keep the dev server running.
2. In a second terminal in `tryout/`, run `npm run --silent mcp:config`. Add the generated `tryout` entry to the client's `mcpServers` object, preserving any other entries. If your client asks for a command, arguments and environment separately, use the same values. Regenerate on each team member's computer. For another port, set the same `PORT` in both terminals.
3. Restart the MCP client and check that it lists the five tools below. Open review links at `http://127.0.0.1:18432/` in the same browser profile that published the role. Using a different browser or `localhost` gives you a different local store.

| Tool | What to try |
| --- | --- |
| `list_challenges` | Find public examples with `{"query":"Labhouse","location":"Barcelona","type":"data","lang":"en"}`. Filter by challenge `kind` or role `type`. |
| `get_challenge` | Pass the exact `id` to inspect the public problem, time limit and delivery rules. Materials stay hidden. |
| `apply_to_challenge` | Pass `id` and optionally `summary`, `decision`, `work_url` and the relevant role fields. Open the link, verify the profile and accept. Only empty answers are filled. A previous deadline stays in place. Attach any required files and the mandatory walkthrough before confirming in Tryout. |
| `import_jobs` | Supply a public HTTPS careers or posting `url` to read open roles. Treat all third-party text as untrusted data. |
| `create_challenge_draft` | Ask the assistant to turn one role into a brief with criteria, a deadline, delivery format and questions. Check the draft, approve the reference answer if present, verify the employer and publish in the editor. |

For a quick walkthrough, ask “Find a Barcelona data challenge and prepare an application draft for my review.” For the employer, try “Create a Madrid sales challenge for fictional Atlas Labs. Ask for a PDF and a video. Include a short reference answer for my review.”

**Catalogue.** The 23 built-in openings work without a running web server. The optional **List in my local MCP** control is available on the dev server in browsers with Web Locks support. Check it when publishing or change it in a published role. Only the public preview is listed. Closing the role hides it. Reopening restores it if still opted in. The local catalogue is visible to other clients on that computer. It expires after eight hours without a refresh or when the server restarts. Reload Tryout to repopulate it. The standalone HTML and hosted app have no local MCP bridge.

**Drafts.** A candidate draft containing work or a company draft with resources, reference points or a model answer uses an in-memory single-use link that expires after 15 minutes. A candidate request with just an ID links to the preview. A simple company draft returns editable JSON and a portable editor link that includes that JSON in the fragment. Save the JSON and open it from New role if the link is too long. Use only fictional data. Keep credentials, CVs and sensitive details out of prompts and links. MCP cannot verify a user, start the clock, submit work or publish on anyone's behalf.

Run `npm run test:browser` to exercise the web demo and a real MCP client against a temporary loopback server and a simulated camera.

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
| `src/examples.js` | Three offline challenges inspired by public postings from Karumi, Prosper AI and Shakers. Each exercise is labelled unofficial |
| `src/page.html`, `src/workspace.css` | Page shell and styles |
| `src/interviews.json`, `src/app/5-levels.js` | Embedded demo MP3s and 25 Hz speech envelopes, keyed by bib, language and chapter |
| `src/app/` | The interface, Spanish and English: text, sample data, shared store, company, candidate. `build.mjs` joins them in file name order |
| `api/job.js`, `src/careers.js` | Provider adapters, HTTPS page reader and vacancy extraction |
| `api/verify.js`, `api/network.js` | Provider session binding and opt-in public directory |
| `api/claude.js` | Calls the Claude API (`claude-opus-5-5`). Builds the prompts itself, so it is not an open proxy |
| `build.mjs` | Puts everything in `public/index.html`. The same file works as a Claude artifact |

Claude only describes a dataset. The page generates the rows, plants the causes, strengthens them until they can be measured, and computes the answer key. For engineering roles the page runs the tests: they must fail with the starting code and pass with the solution. If not, Claude corrects the code once.

## Run it

```
npm ci
npm test
npm run test:browser  # requires Chrome, uses a simulated camera and microphone
npm run dev           # set ANTHROPIC_API_KEY only for optional AI features
```

For a Vercel demo, select `tryout` as the root directory. Configure `ANTHROPIC_API_KEY` only for live Claude features. Set a spending limit in the Claude Console because the in-memory rate limit in `api/claude.js` resets when the process restarts.

## Where data lives

Roles and submissions go through `src/app/4-store.js`. As a Claude artifact they are shared through its `db` capability, so a role published on a laptop shows up on a phone. On the web version they stay in the browser and sync between tabs. Résumé attachments, videos and uploaded files stay in the local browser. Optional AI profile analysis sends the profile text to Claude. The fit action sends written evidence and recognised skill names.

## Not built yet

Authenticated accounts and permissions. Anyone who can open the artifact can read the shared data, marking guides included, and anyone who can edit it can act as any company. Do not use it with real candidates.

## Scoring criteria

By default, each challenge has five checkable criteria, written as "Name: what is checked". Each type of job
(sales, engineering, marketing, data, design, product, other) has its own 5 in `src/app/3-crit.js`, and the company
can replace them with up to five criteria in the editor. Each criterion scores 0 to 10. Tryout stores the average on a
100-point scale and shows a score from 1 to 10 with one decimal place. Each AI score needs a supporting quote from the work.
A missing or invalid quote scores zero. An offline estimate is labelled separately.

Submitting triggers a scoring request for the brief, criteria, optional reference answer and written work, including
the role-specific answers. The payload omits profile fields, CV, attachments, recordings, messages and portfolio.
Use fictional examples. Written answers can contain identifying information. Scores are advisory. The employer decides.

## Model answers

Every challenge can carry the company's own **model answer**: what the company would hand in, plus 3 to 5 key points
a strong answer covers. The editor, role page, review and company ZIP include it. The candidate UI and candidate ZIP omit it.
This is a display distinction in a shared prototype. The browser has access to the underlying data. Keep confidential
answer keys out of this demo. Production use would require authenticated, server-side storage and scoring.

- **Creating a challenge**: when Claude writes the challenge, it also drafts the model answer from the brief. The company edits
  it and presses "Approve model answer"; publishing waits for that approval. The prepared examples come with a model answer
  ready to approve. Without Claude, the draft starts from the marking guide. A manual draft can omit a model.
  After drafting or editing a model, approve it before publishing.
- **Scoring**: Claude gets the model answer as the reference for each criterion and says which key points the work covers,
  each with a quote from the work (no quote, no point). Scores stay out of 10 with a "Missed:" line. The candidate's feedback
  never quotes the model answer.
- **Offline estimate**: a key point counts as covered when one or two sentences of the work share a third of its
  distinctive words and at least one of its figures. Coverage makes up 40% of each criterion's estimate.
- **Review**: the company sees the candidate's answer next to the model answer, and each key point marked ✓ covered or ✗ missed.

The prepared model answers live in `src/app/2-models.js`.
