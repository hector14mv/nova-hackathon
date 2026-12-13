# Tryout

## How Claude powers Tryout

A job description goes in. A validated, unpublished challenge comes out, and the employer reads it before anyone else does. The work in between is done by an agent built with the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) (`@anthropic-ai/claude-agent-sdk`), running on the server.

```mermaid
flowchart TD
  demo["Guided demo · #demo"] --> api
  company["Company workspace · New role"] --> api
  client["Claude or another MCP client"] --> mcp["Local MCP server · mcp.mjs<br/>generate_tryout"]
  mcp -- "session linked to an employer" --> api["POST /api/generate-tryout<br/>origin, role, rate and size checks"]
  api --> agent["Claude Agent SDK · query()<br/>20 turns, 1 USD and 170 s at most"]
  agent <--> tools["Seven Tryout tools, in process<br/>no shell, files or web"]
  tools --> engine["Deterministic engine<br/>dataset rows, arithmetic, rules"]
  agent --> gate{"Latest revision passed<br/>every check?"}
  gate -- yes --> review["Employer reviews and publishes"]
  gate -- no --> error["Clear error or labelled prepared example"]
  review --> candidate["Candidate applies with work and video"]
```

### The agent and its tools

`agents/tryout-generator.mjs` starts one `query()` per request. Claude chooses what to test, writes the exercise and decides what to fix. Code does everything that must be exact.

| Tool | What Claude decides | What the code does |
| --- | --- | --- |
| `analyze_job_description` | Employer, skills, competencies and one decision worth testing | Checks the shape and keeps them for the later steps |
| `generate_dataset` | Columns, causes and noise | Generates the rows, plants the causes and measures them |
| `load_scenario` | Nothing. The guided demo uses it instead of `generate_dataset` | Returns the fixed clinic pilot and its exact figures |
| `prepare_challenge_draft` | Title, task, deliverable, criteria, questions and files | Stores a new revision. Earlier checks no longer count |
| `validate_challenge` | | Applies the product rules, such as length and file references, and looks for the employer's name in the exercise |
| `validate_materials` | | Checks that every file mentioned exists, that contacts and links are fictional and that no sentence gives a planted cause away |
| `check_solution_feasibility` | Steps, minutes and the calculations behind the answer | Adds up the time, recomputes the arithmetic and rejects figures that are not in the materials |
| `prepare_evaluation_guide` | Weak and strong answers per criterion, and follow-up questions | Refuses a revision that has not passed the three checks |

**How it validates.** A failed check returns the reasons, and Claude writes another revision. Claude cannot declare itself finished: the server returns a draft only if its latest revision passed all three checks and has a guide. The final receipt is structured output with a JSON schema. The interface shows the real trace, rejected attempts included, under **Generated live**. Exercises with code get one more test in the employer's browser: the tests must fail with the starting code and pass with the solution.

**Limits and safety.** The built-in Claude Code tools are off, and only the tools above are allowed. There are no project settings, saved sessions or access to the repository. The job description is marked as untrusted data, and Claude is told not to follow instructions inside it. If one slipped through, it could only reach the tools above. Candidate CVs are never sent to this agent. Keys stay on the server.

### The MCP server and roles

`generate_tryout` uses the same endpoint and the same agent as the web app, and reports progress while it works. The client receives a summary and a single-use review link. The marking guide stays in Tryout.

An assistant needs the right role, and the server holds it. A person opens **Roles** or **Profile**, completes the labelled verification, chooses **Connect my assistant (MCP)** and gives the one-time code to the assistant. `link_account` exchanges it for a session of up to eight hours. A role written in a prompt or a tool argument has no effect.

| Session | Can | Cannot |
| --- | --- | --- |
| Employer | Generate Tryouts, import jobs, prepare drafts, read the catalogue | Apply or collect candidate materials |
| Candidate | Read the catalogue, prepare an application, collect materials the person shared | Generate, draft or import |
| Not linked | Read the catalogue, import jobs and prepare drafts or applications for a person to review | Generate Tryouts |

Publishing, applying and sharing files always need a person to confirm in Tryout. This is lightweight access control for a local demo. The web page reaches the endpoint from its own origin, with rate limits but no account. It is not production authentication.

### Run the agent

```sh
npm ci
npm run dev                  # then open http://127.0.0.1:18432/#demo
npm run agent                # the Prosper AI scenario in the terminal, with every tool call
npm run agent -- shakers en  # another posting gives another challenge
npm run test:live            # the guided demo in Chrome with the real agent
```

Set `ANTHROPIC_API_KEY` in a private `.env` and start with `npm run build && node --env-file=.env dev.mjs`. On your own computer, the SDK can also use an existing Claude Code login. A run usually takes 30 to 75 seconds. The ones we measured cost between 0.12 and 0.35 USD. `TRYOUT_AGENT_MODEL` changes the model (`claude-opus-5-5` by default). `TRYOUT_AGENT=off` turns the agent off, to rehearse the fallback.

### What is real and what is simulated

| Real | Simulated or prepared |
| --- | --- |
| The agent run, its tool calls, checks and the generated draft | Verification of companies and candidates |
| Generated datasets and recomputed arithmetic | The clinic pilot of the guided demo, which is fixed so the sample memo and video match it. Its skill tags are fixed too |
| The MCP server, one-time codes and server-side role checks | The employers. They do not take part, and nothing is sent to them |
| CV reading and keyword matching, in the browser | Lucía, her CV and video, the applicants and the interview |

Without a server, credentials or time, the guided demo offers a **prepared example** and says so with the reason. It never carries the **Generated live** label. The offline file always uses that example. The agent needs the Node server: the SDK's native program is too large for a serverless function, so `.vercelignore` leaves it out of a hosted deployment.

## Present in five minutes

From this directory, run `npm run demo`. Unzip `demo/Tryout-demo.zip` and open `Tryout.html` in Chrome. For the local web version use [#demo](http://127.0.0.1:18432/#demo) or the five-minute button on the landing page. Read the [timed walkthrough](../BUILD_DAY.md) and [Spanish speaker sheet](src/demo/Guion-Prosper.pdf).

1. Start as Prosper AI. Generate a Tryout from the Barcelona AI Product Manager description, review the exercise and publish it inside this session. On the dev server a live agent writes it in about 30 seconds and shows each tool call. **Use the prepared example** skips the wait. The offline file always uses the prepared example and labels it. The regular company workspace also supports any job description, manual authoring and MCP drafts.
2. Upload a résumé or paste its text. PDF.js and Mammoth are bundled for offline reading. Use a text-based PDF or DOCX, plain text or [Lucía's cached sample PDF](src/demo/CV-Lucia-Vega.pdf). Check your name and matching skills. The percentage counts distinct challenge keywords detected in the profile, including incidental mentions, rounded to the nearest integer. It is independent of recommendation order and is hidden when skills are unavailable.
3. Start the Tryout with simulated verification. Choose **Record my video** to film yourself with the camera. The sample [memo](src/demo/Decision-Prosper-es.pdf) is attached for you. Record as many takes as you like, or load the narrated sample. Click **Submit application**.
4. Switch to the employer, play the video, inspect the attachment, open the résumé and send the proposed interview invitation. Return as the candidate and reply.

The company receives the exact file you recorded. `test/recording.browser.mjs` compares it byte by byte, in this demo and in the regular workspaces. A reload clears the guided demo, so the browser asks first when it holds your own video. In the regular workspaces use the same address for both sides: `localhost` and `127.0.0.1` do not share videos.

In a supported desktop browser, choose **Screen + camera** to record a tab, window or display with a circular camera overlay. Allow camera and microphone access, pick a corner in the preview and start recording. Only the microphone supplies audio. Stop sharing or select **Stop and review** to attach the clip. Review it before submitting. There is no video upload anywhere in the product: companies want to meet the person, so every clip is recorded in Tryout. Candidates can repeat a take as often as they like before the deadline, and only the last one is sent.

This walkthrough keeps its data in memory. Generating sends only the public job description to the agent, never the CV. It uses the same submission, file checks, review and messaging logic as the rest of the product. Reload or restart to clear this run, including any custom clip. The four portable files contain no custom recordings. A normal workspace reset is a separate action that clears saved local data.

## Full workspaces

- Select Prosper AI on the start screen. In [Company](http://127.0.0.1:18432/#company), choose AI Product Manager in Barcelona. Four fictional candidates have illustrated, voiced explanations. Review the video and work together, open the résumé and send a message or an invitation. The list is ordered by submission date.
- In Candidate, open Submissions on mobile to see Noa's local invitation. Open a challenge to submit new work. Submitting shares the candidate's name, work and video with the company, and the last step says so. A text snapshot of the profile résumé is attached by default and can be unticked.
- On the web, use Both or two tabs of the same browser for the end-to-end demo. A phone and laptop do not share browser storage. The Noa inbox example is local only.
- The résumé tab includes a discussion prompt. The four examples are scripted and labelled. An optional AI button can request evidence and a question from Claude using the role, skill labels and written work. The recruiter chooses whom to invite. Local matching and prepared prompts work without a key.
- Use fictional data only. Résumé snapshots and recorded video stay local. The name is part of the submission. In a shared artifact, anyone with access may read the shared fields.

## Completed examples

The local demo profile starts with five finished cases in **Submissions**. **Show examples** is also available in **Portfolio**. Candidates who register with their own CV start with these examples off. Switching them on or off does not change application records, published jobs, hiring counts or saved projects. Each example includes a narrated clip with a transcript, a ZIP, a decision, a lesson and fictional feedback. The original opening stays available. A case becomes a saved project only after the candidate explicitly saves a copy.

The sample text and data are in `src/app/3-completed.js`. The ten portfolio clips under `src/case-media` use the original portfolio artwork and local synthetic voices. The checked-in files work offline. To regenerate them on macOS, install Chrome and FFmpeg with ffprobe, enable the Mónica and Samantha voices, and run `node scripts/render-cases.mjs` before rebuilding.

## Registration and people

Enter from the landing page to register. Candidate registration starts with a CV file, pasted text or an explicit sample. Confirm or edit the name suggested from the CV header. Choose areas and hobbies, then optionally add X, LinkedIn and GitHub usernames or profile links. The CV is parsed in the browser. Keeping its text across visits is opt-in. Attaching it to a particular submission saves a separate local snapshot.

In **Profile**, review and edit the short bio, dated roles, education, skills and languages. The local parser looks for Spanish or English headings and readable text. It also reads designed PDFs: spaced headings, dates on the right and skills in a label column. The company sees the attached résumé in this same format. Missing or unusual sections may need manual corrections. The About field never falls back to the full document. Editing these fields leaves the original résumé text intact. Opt in under **My résumé** to keep both the text and the extracted details across reloads. **All** and **For you** share search and filters. Saved challenges remain independent.

The public card is opt-in and editable under Profile. It contains only the display name, short description, professional interests, hobbies and optional social links. The People tab suggests cards based on shared interests and hobbies. It shows shared interests and lets members exchange connection requests. Only accepted connections can chat. Self-reported cards are independent of identity checks. No application, decision or CV is part of the directory.

Search People by name, location, role or interest. On desktop the selected profile stays beside the results. On a phone, tap a name to open the full profile and use the back button to return to the same scroll position. Fictional profiles include an introductory note and a conversation topic. Their [generated portraits](src/people-art.md) are embedded in the build. Live profiles use initials and their opt-in public fields.

The directory returns only the viewer’s own connections and conversations.

For a solo demo, accept a sample request or use **Simulate acceptance** on a sent request. Mock profile social icons are illustrative. Sample conversations and requests persist in browser storage until reset. Simulated replies are scripted.

For a two-person demo, use separate browser profiles on the same dev server. Publish both cards, connect in People, accept under Requests, then message from Connected people. People refreshes every five seconds while open. Each browser holds a private bearer token. The dev server retains public cards, relationships and the last 100 messages per pair in the ignored local file `.tryout-network.json`. Editing a shared card renews its 24-hour lifetime. Withdrawal or expiry removes associated requests and conversations. The file is unencrypted, so use fictional data. Serverless instances only keep in-memory state. The standalone artifact supports sample contacts.

## Startup catalogue and saved challenges

The standalone build includes 18 additional job snapshots from nine startups, with original posting links, fictional exercises and bilingual submission materials. Availability may change. The companies have not commissioned these exercises. The catalogue survives a demo reset. All current postings have [bundled employer marks](src/logos/README.md), so the demo works offline. Imports reuse the matching company image when available. Unknown employers use an initial.

After registration, **For you** prioritises selected fields, matching résumé keywords and time fit. Outside selected fields, two overlapping skills are required. The reasons are shown on the card. On desktop the Explore heading, search and tabs stay in view when scrolling. **All** and **For you** open with filters expanded. You can collapse the filters without losing your selections. Bookmark from the list or detail view and open **Saved** to see the newest saves first. Saving does not start the timer. Saved IDs are private to the current browser and disappear on reset.

## Private portfolio

Open **Portfolio** in the candidate workspace. A completed submission is a source for an editable project. Use **Save to portfolio** after submitting or from **Submissions**, or pick an available submission in Portfolio. The local sample profile includes a fictional submission for a quick walkthrough.

The draft copies the project title, work description and a decision. Edit them, choose a cover colour and optionally add a lesson or an HTTPS link. Saving or removing a project leaves the original submission unchanged. Projects are kept in `tryout-portfolio` for the current browser profile. They are never published to People, sent to employers or synced across devices. Anyone with access to this browser profile can access this data. The reset button on the main landing page also clears the portfolio. Restarting the five-minute walkthrough leaves it alone.

**Export portfolio** lets the candidate select individual projects and add an optional signature. Review the preview before copying text, downloading a self-contained HTML page or using the browser's print dialog to save a PDF. Only the selected project fields and signature are included. Application links, CVs, video, attachments, feedback, ratings and status are not copied automatically. Review any private information typed into the project before sharing it. Copies already exported are independent of later edits or deletion.

## Verification

Registration creates a browser profile. Guests can browse and companies can prepare drafts. A candidate needs approval to start or resume, proceed to video and submit. Employers need approval for the specific company before publishing or reopening. After approval, return to the challenge or draft and explicitly start or publish.

- `npm run dev` runs the labelled simulation when no Didit configuration is present. In the standalone artifact this is also a simulation. In hosted environments the simulation requires explicit `TRYOUT_DEMO=1`. Partial provider credentials disable simulation and fail closed for missing settings.
- For a provider test, configure the variables in `.env.example` in a private `.env` and run `npm run build && node --env-file=.env dev.mjs`. Use separate published KYC and KYB workflow IDs, a random secret of at least 32 characters and the sandbox API key. Keep `DIDIT_ENVIRONMENT=sandbox`. Use only provider test data.
- The API creates a [hosted session](https://docs.didit.me/sessions-api/create-session) with an opaque reference and a signed HttpOnly browser cookie. Open the hosted page, then return and check the [server-side decision](https://docs.didit.me/sessions-api/retrieve-session). Browser redirects cannot grant approval. Only matching approved decisions in the configured environment qualify. A [business workflow](https://docs.didit.me/business-verification/quickstart) also needs matching registered company details. Missing or unfamiliar registry data blocks publication. Verify the registry field mapping and representative authority requirements with your own workflow before considering live use.
- These gates protect the normal demo flow. Production needs authenticated accounts, durable server-side authorisation for every write, verified business representative permissions, controlled session creation and protected persistent storage. Do not expose a live provider key on a public demo. Automated tests mock provider replies and never create billable sessions.

## Rehearse the full product outside the pitch

1. Toggle the theme from the header. The choice persists locally. Open Both and choose New role. Use the prepared Madrid posting or write a challenge from scratch. Choose the role, sector, exercise type, format, deadline, follow-up questions and manual review criteria. Review the brief. If you choose to add a team reference, approve it before publishing. Complete employer registration and simulate verification before publishing.
2. In Candidate, switch between All Tryouts and For you. Choose an office city for local matches. The Tryout growth role is a fictional campaign exercise. The software and sales cases use the public Karumi and Shakers postings.
3. Complete the candidate profile and simulate approval. Start to reveal the exercise title, instructions, criteria and materials and start the local timer. The employer chooses a single continuous limit in hours or days (default two hours). A two-day window lasts exactly 48 hours. It includes recording and submitting the video. Closing the tab does not pause the clock. Employer response days only apply after submission. Access to materials and deadlines is enforced in this demo's interface only.
4. Provide an HTTPS link, PDF or ZIP (25 MB maximum) and a short explanation. The example creates an actual ZIP when accepted. Record the required walkthrough (three minutes maximum). Repeat it as often as you like before submitting. Employers can also require a clip for each follow-up. Camera capture requires localhost or HTTPS and camera and microphone permission. A restricted artifact without camera access cannot complete this step.
5. Compare the engineering format (repository, live demo, test instructions and architecture decision) with the GTM format (buyer, outreach or channel budget and success metric). Open PDFs directly or download files. Switch to the company's role to watch the walkthrough, download the work or open the link. Links and downloaded files are untrusted. Tryout never runs candidate code. The roster badge counts unanswered submissions. Messages has a separate unread count. Contact a candidate before inviting them to a meeting.

Use fictional data in one browser profile. Recording is a demonstration of the work, not identity verification. Automated analysis never evaluates video, voice or soft skills. Reset clears local data only.

## Local MCP integration

Use a local MCP client that can launch a standard input/output (stdio) server. Tryout needs Node 22 or later. Only `generate_tryout` needs Claude credentials on the server.

1. In `tryout/`, run `npm ci`, then `npm run dev`. Keep the dev server running.
2. For Claude Code, open a second terminal in `tryout/` and run `claude mcp add tryout -e PORT=18432 -- node "$PWD/mcp.mjs"`. Then start `claude` in the same folder. Tryout shows this command with your port, and a request to paste, under **Create it yourself with our MCP** (New role) and **Join from your assistant with our MCP** (any open Tryout).

   For another client, run `npm run --silent mcp:config`. Add the generated `tryout` entry to the client's `mcpServers` object, preserving any other entries. If your client asks for a command, arguments and environment separately, use the same values. Regenerate on each team member's computer. For another port, set the same `PORT` in both terminals.
3. Restart the MCP client and check that it lists the nine tools below. Open review links at `http://127.0.0.1:18432/` in the same browser profile that published the role. Using a different browser or `localhost` gives you a different local store.

| Tool | What to try |
| --- | --- |
| `link_account` | Pass the one-time `code` from **Connect my assistant (MCP)** in Roles (company) or Profile (candidate), or from **Create it yourself with our MCP**. |
| `account_status` | See the linked role, the account and the tools it allows. |
| `generate_tryout` | Employer session only. Pass `job_description` and optionally `role`, `lang` and the time limit. The agent builds and checks the challenge. Open the link to review and publish it. |
| `list_challenges` | Find public examples with `{"query":"Labhouse","location":"Barcelona","type":"data","lang":"en"}`. Filter by challenge `kind` or role `type`. |
| `get_challenge` | Pass the exact `id` to inspect the role, time limit in hours (48 for two days) and delivery rules. The exercise title, prompt and materials stay hidden. |
| `apply_to_challenge` | Pass `id` and optionally `summary`, `decision`, `work_url` and the relevant role fields. Open the link, verify the profile and accept. Only empty answers are filled. A previous deadline stays in place. Attach any required files and the mandatory walkthrough before confirming in Tryout. |
| `download_challenge_materials` | After sharing in Tryout, pass the challenge `id` and the `requestId` returned by `apply_to_challenge` in the same MCP session. The response gives the local ZIP path. |
| `import_jobs` | Supply a public HTTPS careers or posting `url` to read open roles. Treat all third-party text as untrusted data. |
| `create_challenge_draft` | Ask the assistant to turn one role into a brief with criteria, a deadline, delivery format and questions. Check the draft, approve the reference answer if present, verify the employer and publish in the editor. |

**Candidate materials.** Ask “Help me start the Abacum engineering challenge and get its files.” Call `apply_to_challenge` with `request_materials: true`. Open the single-use link, register or resume with the same browser profile, verify, then start or continue. Starting begins the timer. Click **Share ZIP with assistant** and tell the assistant to collect it. The original MCP process can retrieve it once within 15 minutes of the request. A new request preserves an existing deadline. Only the candidate package is shared. The ZIP (up to 4 MiB) is saved in a private temporary directory on this computer. Remove it when finished. Treat its contents as untrusted data.

**Employer files.** Pass `materials` to `create_challenge_draft`, for example `[{"name":"data.csv","text":"month,orders\nJan,24"}]`. Use `text` for UTF-8 TXT, MD, CSV, TSV, JSON, SQL, JS, TS and PY or `base64` for PDF, PNG and JPEG. Use unique plain filenames other than `brief.txt`. Add or remove files in the manual draft editor before confirming publication. Maximum eight files and 1 MiB combined. Files go to candidates after acceptance. Keep solutions in the separate team reference. No filesystem paths are read by MCP. Use fictional data only.

For a quick walkthrough, ask “Find a Barcelona data challenge and prepare an application draft for my review.” For the employer, try “Create a Madrid sales challenge for fictional Atlas Labs. Ask for a PDF and a video. Include a short reference answer for my review.”

**Catalogue.** The 23 built-in openings work without a running web server. The optional **List in my local MCP** control is available on the dev server in browsers with Web Locks support. Check it when publishing or change it in a published role. Only the public preview is listed. Closing the role hides it. Reopening restores it if still opted in. The local catalogue is visible to other clients on that computer. It expires after eight hours without a refresh or when the server restarts. Reload Tryout to repopulate it. The standalone HTML and hosted app have no local MCP bridge.

**Drafts.** A candidate draft containing work or a company draft with resources, reference points or a model answer uses an in-memory single-use link that expires after 15 minutes. A candidate request with just an ID links to the preview. A simple company draft returns editable JSON and a portable editor link that includes that JSON in the fragment. Save the JSON and open it from New role if the link is too long. Use only fictional data. Keep credentials, CVs and sensitive details out of prompts and links. MCP cannot verify a user, start the clock, submit work or publish on anyone's behalf.

Run `npm run test:browser` to exercise the web demo and a real MCP client against a temporary loopback server and a simulated camera.

## Import a job

In New role, paste [Prosper Careers](https://www.getprosper.ai/careers), filter by Madrid and select AI Product Manager. Click **Generate Tryout with our AI**. A pop-up shows the real progress, then the draft. Approve it there or open the full editor. You can also write your own. If another Tryout from the same company and posting is open, candidates see the latest one. The original posting, company website and editable summary travel with the published challenge. The employer is not part of this demo.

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
| `src/app/6-maker.js` | The generation pop-up in the company platform |
| `agents/` | The generation agent: schemas, prompts, tools, the fixed demo scenario and the SDK call |
| `api/generate-tryout.js` | Access checks, limits and the progress stream for the web app and MCP |
| `mcp.mjs`, `mcp-bridge.mjs`, `mcp-sessions.mjs` | MCP tools, the local handoff and the linked roles |
| `api/claude.js` | Single Claude API calls for the optional features, and for generation where the agent is not available. Calls the Claude API (`claude-opus-5-5`). Builds the prompts itself, so it is not an open proxy |
| `build.mjs` | Puts everything in `public/index.html`. The same file works as a Claude artifact |

Claude only describes a dataset. The page generates the rows, plants the causes, strengthens them until they can be measured, and computes the answer key. For engineering roles the page runs the tests: they must fail with the starting code and pass with the solution. If not, Claude corrects the code once.

## Run it

```
npm ci
npm test
npm run demo          # build the portable kit
npm run test:browser  # requires Chrome, uses a simulated camera and microphone
npm run dev           # the agent needs ANTHROPIC_API_KEY or a Claude Code login
```

For a Vercel demo, select `tryout` as the root directory. Configure `ANTHROPIC_API_KEY` only for live Claude features. Set a spending limit in the Claude Console because the in-memory rate limit in `api/claude.js` resets when the process restarts.

## Where data lives

Outside the temporary `#demo` session, roles and submissions go through `src/app/4-store.js`. As a Claude artifact they are shared through its `db` capability, so a role published on a laptop shows up on a phone. On the web version they stay in the browser and sync between tabs. Résumé attachments, videos and uploaded files stay in the local browser. Optional AI profile analysis sends the profile text to Claude. The fit action sends written evidence and recognised skill names.

## Not built yet

Authenticated accounts and permissions. Anyone who can open the artifact can read the shared data, marking guides included, and anyone who can edit it can act as any company. Do not use it with real candidates.

## Optional team reference

A company can write an example solution and key points for interview preparation under **Team reference**. Prepared examples live in `src/app/2-models.js`. A draft can also come from Claude or an MCP handoff. The employer must approve any added or edited reference before publishing. Without a reference, publication requires only a valid brief and business verification.

The candidate interface and exports omit the reference. The shared demo has no access controls, so only use fictional data. Submitting work does not call Claude. The employer can explicitly request qualitative interview notes from the résumé tab.
