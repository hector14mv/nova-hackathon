# Tryout · Claude Community × Nova Hackathon

**One question for the audience** — How would you spot a good AI product manager before the first interview?

## Five-minute presentation

Use one tab of the regular platform. Run `npm run dev` in `tryout/` and open [Tryout](http://127.0.0.1:18432/). Before going on stage, click **Reset demo** on the home page and confirm so both registrations start empty. A live Claude agent writes the Tryout. Verification is simulated, and nothing ever reaches a real employer.

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:35 | **I’m hiring**. Register Prosper AI with the sample details and simulate the verification. **New role → Try Prosper AI careers → AI Product Manager, Barcelona**. | This is the real careers page, read a second ago. |
| 0:35–1:30 | **Generate Tryout with our AI**. Narrate the steps in the pop-up, usually 30 to 50 seconds. Read the result, open **Generated live** if there is time, then **Approve and publish**. | The agent reads the job, invents the data and checks its own draft. If a check fails, it has to fix it. Nothing goes live until I approve it. |
| 1:30–2:15 | **See it as a candidate**. Upload the CV, pick interests and simulate the verification. The new Tryout is the first in the list. | My CV suggests what fits me. It stays in this browser until I apply. |
| 2:15–3:30 | Start it. In **Your work**, add your own or **Fill in an example**. Your résumé is already attached. Record **Camera only** for 20 to 30 seconds. Answer the last question and send it. | Here is how I would decide, in my own words. |
| 3:30–4:30 | **See it as the company**. Play the video you have just recorded, then **Invite to interview**. | We have something concrete to talk about before our first conversation. |
| 4:30–5:00 | Exit, **I’m a candidate → Submissions** and accept. | My résumé helped me find the role. My work gave the team a reason to talk. |

**Backup.** If generation fails, the pop-up says why and offers **Use a prepared example**, which is labelled. Say so too. Without internet, use [the guided demo](http://127.0.0.1:18432/#demo) or the offline presentation from `npm run demo`. Both tell the same story with a prepared example.

Video is always recorded in Tryout. Record again as often as you like: only the last take is sent. The first recording asks for camera and microphone access, so do it once on the presenting computer before the demo. **Screen + camera** also needs the macOS screen recording permission. On the platform the video is saved in the browser and survives a reload. The guided demo lives in memory, so do not reload it. Each take lasts three minutes at most. If time is short, use the built-in CV and play only the first few seconds of the video. Restarting the guided demo resets just this run. Rehearse once offline with audio enabled. Prosper AI and the other employers are not participants. The challenge, application and interview are fictional.

## Optional questions after the pitch

- **Company** — Open the regular Prosper AI workspace. Review the four Barcelona applications by name, filter by response status, play an answer, inspect the work, or write a message. The hiring team decides whom to invite.
- **New opening** — Import a posting, use a prepared example or create a brief. Select the deliverable, deadline and video questions. Verify the company in the labelled simulation before publishing. Show the candidate the problem before revealing the materials.
- **Candidate** — Open Explore, review recommendations, filter or save a Tryout. Check the original posting, confirm the extracted profile and verify the candidate. A submission requires work and video. The company sees the candidate's name, and the CV unless they untick it.
- **Private portfolio** — Use Submissions to inspect narrated examples, keep a project privately and export a selected project. The public People directory never displays application history.
- **People** — Find a peer by shared interests, accept a request and open a conversation. Sharing a card is optional.
- **Assistant** — Show a local MCP draft and the human confirmation steps for publication and application. **Create it yourself with our MCP** (New role) and **Join from your assistant with our MCP** (any Tryout) show the exact command and request. Create a code to link the company, then ask it to generate a Tryout from any job description. The candidate role is refused by the server. Live generation needs `ANTHROPIC_API_KEY` or a Claude Code login on the presenting computer.

## Rehearsal

Use a desktop browser at normal zoom. Check both languages and themes. Test one uninterrupted run and a restart. Outside the guided demo, use `#both` to rehearse authoring, publication, application with video, invitation, acceptance and a follow-up message. Keep the two panes in the same browser profile.
