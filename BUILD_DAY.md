# Build day: Nova hackathon

Theme: **networking**. Idea: **Real Connections** (warmest path to a company through the network you already have). This file is the source of truth for the day: update it
**before** the code whenever plans change.

## 1. Scope in five lines

- Who it is for: professionals in Spain changing jobs or sectors whose network feels weak (100 of 200 in the kit rate it 2/5 or lower).
- The one thing it does: pick a target company, see the warmest chain of introductions (not the shortest), and get a Claude-drafted double opt-in intro.
- What the judge sees: Daniela P. (R054, nurse in Valencia) reaches Derporis via Raúl (0.50) instead of messaging the recruiter cold (0.45); a hidden ex-colleague grows her reach.
- What is faked: nothing is sent; the other side's "yes" is simulated. Tie-strength weights are assumptions; counts are measured on the kit.
- What is out: Match, Events and Local tabs stay as secondary tabs / use-case slides, not demo beats.

## 2. Demo script v0

Three minutes, numbered beats. Every feature must appear in a beat or it is not built.

1. Problem (20 s): three quotes from the challenge + "100 of 200 rate their network ≤ 2/5".
2. Your network (30 s): Daniela's ego graph, 7 contacts, toggle hidden ex-colleague ties.
3. Warmest path (40 s): Derporis → via Raúl 0.55 × 0.90 = 0.50 beats direct 0.45. Explain "shortest is not warmest".
4. The intro (40 s): live Claude draft to Raúl + forwardable blurb with one gap only Daniela can fill.
5. Bigger than you think (20 s): reach 16 → 20 with one hidden tie; 57 of 86 ex-colleague pairs never declared. Switch to Hannah B. (R181): her "Technology in Barcelona" event circle shows 6 people she has not met yet, and the path card names it as common ground. On Events, "Your events" shows her last event (Tech in Barcelona, 2023), who she met where (2019, 2023) and her next event with three people to meet there. "I'm going" drafts a heads-up telling Montse that Hannah is going and asking if they'll be there; "Say hi" warms up Camille before the event.
6. Business + ask (30 s): who pays, why now, next steps.

## 3. Timebox

| Block | From | To |
|---|---|---|
| Scope + script + first deploy | Sat 10:00 | Sat 12:00 |
| Build (checkpoint every 90 min) | Sat 12:00 | Sat 20:00 |
| Integrate + deploy | Sat 20:00 | Sat 22:00 |
| Demo polish, slides, 1-min video | Sun 09:00 | Sun 13:00 |
| Rehearsal + buffer | Sun 13:00 | Sun 15:30 (submit) |

## 4. Split

Who builds the spine (data model, main flow, integration) and who builds which leaf piece, behind which interface.
Claim each piece on the bus before starting it.

| Piece | Owner | Interface |
|---|---|---|
| | | |

## 5. Deploy checklist

- [ ] Project linked
- [ ] Env vars set
- [ ] First deploy done
- [ ] Public URL: _TBD_

## Separate prototype walkthrough: Tryout

1. Select the demo workspace before entering. Open Prosper AI's Barcelona AI Product Manager listing. Of the 100 fictional submissions, four have scripted interviews. Filter by résumé to play them and compare work, career history and evidence. The reminder pilot is an invented exercise inspired by a public use case.
2. Import a published job URL, check the employer, location and responsibilities, then review the scoring criteria, approve the model answer and publish a challenge. Use the Madrid example for the offline path.
3. Upload a fictional CV, inspect the matching skills and recommendations, and open the company and original vacancy links. Submit a challenge with an optional local CV and check the response on the mobile layout. Browser storage does not sync across devices. No real applications are sent.
4. Toggle light and dark mode. Create a software, sales or marketing challenge, set a deadline and video questions, and select the accepted deliverable. Try a draft from an external assistant.
5. In Explore, scroll through the openings with the heading, tabs, search and expanded filters pinned on desktop. Switch between For You and all openings with the same filters, then accept the brief to unlock materials. Attach a link, ZIP or PDF and record or upload the required explanation.
6. In Ranking, expand a score, shortlist an entry and compare the work with the model answer. Filter the hiring inbox, open the demo or download the file, watch the explanation and exchange messages before scheduling a meeting. Switch to the candidate to review personal feedback and rank by bib. Files and recordings stay in the local browser.
7. Register with a CV, confirm the extracted name, review your short bio, work history, education and skills in Profile, then correct a field without changing the original CV. Choose interests and hobbies, and preview the public card with optional X, LinkedIn and GitHub links. Compare suggested people by shared interests. Application history is private to the candidate and the receiving employer.
8. Explore without verification, then verify the candidate before starting an application and the employer before publishing or reopening a challenge. Use the explicitly labelled local simulation for the hackathon.
9. Compare an engineering submission with a GTM plan. Open the repository and live demo or inspect the target customer, outreach copy and success metric next to the uploaded plan.
10. In People, explore the network map, select a person and follow a mutual connection. Sample connections are fictional. Live connections between two other people require both people to opt in and one to be your contact. Search for a role or hobby, open a profile, compare shared interests, send a request, accept an incoming request and open a conversation from Connected people. Reload to see the same connections and chat. Sample profile social icons are illustrative.
11. Identify each employer by its logo in the list and details, including Prosper AI, Karumi and Shakers. Keep the unofficial demo notice and source links visible. Browse the built-in startup job snapshots, open the original posting, and compare the custom Tryout exercises suggested for two different CVs. Reset the demo to confirm the starter catalogue remains available.
12. Bookmark a challenge from the mobile list, open Saved after reloading, and remove it from the detail view. Bookmarks stay private to that browser.
13. In Submissions, enable Show examples to open five finished cases. Play the narrated walkthrough, inspect the transcript, download a sample ZIP and check the same opening is still available. Turn a completed submission into a private portfolio project. Edit the story separately from the original application, reload, preview only the selected projects, and export a copy. Remove a project without deleting its original submission. CVs, attachments, application status and employer feedback stay out of the portfolio.
14. Use the local MCP client to create a challenge draft. Approve the reference answer, opt in to the local catalogue and publish from the verified company workspace. Find the new role from the assistant, open a candidate draft and show that the timer starts only after acceptance. Submit with a video, review the work in the company tab and close the role to remove it from the local catalogue.
