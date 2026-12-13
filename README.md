# Tryout

**Let your work introduce you.** Tryout gives candidates a job problem to solve and a few minutes to explain their decisions. Hiring teams see the work and hear the reasoning before the first interview.

[![Watch First Move, the 36-second Tryout film](docs/media/tryout.jpg)](docs/media/tryout.mp4?raw=true)

[Watch the film (MP4)](docs/media/tryout.mp4?raw=true) · [Film credits](docs/media/credits.md) · [Five-minute pitch](PITCH.md) · [Demo script](BUILD_DAY.md)

## Would you expand the pilot on Monday?

In the sample AI Product Manager challenge, a clinic tries voice reminders. Compared with SMS, the voice group has **12 fewer missed appointments** and **42 more calls passed to reception**. That adds over four hours of work for the front desk.

Candidates get the data and write a [one-page recommendation](tryout/src/demo/Decision-Prosper-en.pdf). What would they measure? When would they stop the rollout? The hiring team can read the memo, watch the candidate defend the decision and ask a follow-up question.

## Run Tryout locally

Clone the repository and start at its root with Node.js 22 or later.

```sh
git clone https://github.com/hector14mv/nova-hackathon.git
cd nova-hackathon/tryout
npm ci
npm run dev
```

Open [Tryout](http://127.0.0.1:18432/) in one desktop browser tab. Use the same browser profile and address throughout so both sides can see the same application and recording.

1. **Create a role.** Choose **I’m hiring**, register Prosper AI with the sample details and complete the simulated verification. Open **New role → Try Prosper AI careers** and select **AI Product Manager, Barcelona**.
2. **Publish a challenge.** Choose **Generate Tryout with our AI**. Claude drafts the exercise from the job description, creates sample data and runs checks on the numbers. Review the draft, then select **Approve and publish**.
3. **Apply.** Select **See it as a candidate**, upload [Lucía’s sample CV](tryout/src/demo/CV-Lucia-Vega.pdf), choose interests and complete verification. Open the new Tryout and add your work or choose **Fill in an example**. You can uncheck the résumé attachment before sending.
4. **Explain your decision.** Record up to three minutes in Tryout with **Camera only** or **Screen + camera**. Retake as needed. Only the last take goes with the application. Answer the final question and submit.
5. **Review and reply.** Choose **See it as the company**, play the recording, inspect the work and select **Invite to interview**. Switch back to **I’m a candidate → Submissions** to accept.

Live generation needs a local Claude Code login or `ANTHROPIC_API_KEY`. The agent receives the job description. If generation is unavailable, choose **Use a prepared example**. Tryout labels the source of the exercise.

## Present without Wi-Fi

Run `npm run demo` in `tryout/` before you leave. Extract `demo/Tryout-demo.zip` and open `Tryout.html` in Chrome. The kit includes a [speaker guide](tryout/src/demo/Guion-Prosper.pdf), a sample CV and a decision memo. Choose **Load sample submission** to present the narrated example without a camera.

The [guided demo](http://127.0.0.1:18432/#demo) keeps its session in memory. Reloading clears it. The regular workspaces save applications and recordings in the browser.

## Explore the workspaces

- [Candidate](http://127.0.0.1:18432/#candidate) — Filter and save challenges, export a private portfolio project or meet peers through People.
- [Company](http://127.0.0.1:18432/#company) — Open Prosper AI’s Barcelona role to compare four sample applications, ask questions and send invitations.
- [Both sides](http://127.0.0.1:18432/#both) — Rehearse the full exchange in two panes.
- [Local MCP integration](tryout/README.md#local-mcp-integration) — Run `npm run --silent mcp:config` in `tryout/` to connect an assistant. A linked employer can generate a draft. People confirm publication and submission in Tryout.

**Use fictional data.** Verification and interviews are simulated. No application goes to a real employer. Résumé parsing and skill matching run in the browser. Optional AI profile analysis sends the profile text to Claude. [More about data handling](tryout/README.md#where-data-lives)

Built for **Claude Community × Nova Hackathon** · [How Claude powers Tryout](tryout/README.md#how-claude-powers-tryout) · [Setup and tests](tryout/README.md) · [Team coordination](docs/team-bus.md)
