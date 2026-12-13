# Tryout | Five-minute pitch and live demo

**What if your work was your introduction?**

Use this version when the slides and demo share five minutes. It follows the same fictional application as [BUILD_DAY.md](BUILD_DAY.md), which has the full five-minute demo if you present without slides. Pick one timing plan. One person can run the entire pitch.

## Before going on stage

1. On `tryout-studio`, use Node.js 22+ and run the following from the repository root while you have Wi-Fi.

   ```sh
   cd tryout
   npm ci
   npm run demo
   ```

2. Extract `tryout/demo/Tryout-demo.zip`. Open the extracted `Tryout.html` in Chrome, select English in the guided demo. Check audio and rehearse offline through the accepted invitation. Restart before presenting. Keep the demo open next to the slides. Reloading clears the run.
3. Prepare your résumé or use the [sample](tryout/src/demo/CV-Lucia-Vega.pdf). The offline kit also reads text-based PDFs and DOCX files. Have the [decision memo](tryout/src/demo/Decision-Prosper-en.pdf) ready. The exercise, generation and interview are simulated. Prosper AI is not a partner.
4. For two presenters, agree on “Let’s write the Tryout” as the cue to switch to the product. Use the same laptop for both roles.

## Stage script

### 0:00–0:35 | Problem

**On screen** — *Would you hire me?*

> You're looking for an AI Product Manager. My CV says I’ve run experiments. Would you trust me to decide whether to roll out an AI agent to a second clinic?
>
> I don’t know anyone on your team. How can I show you what I’d do?

### 0:35–0:55 | Users

**On screen** — *A founder hiring a product manager. A candidate looking for an introduction.*

> We're starting with small startups in Spain where the founder still does the hiring. The founder needs to see how someone thinks. I need a way to show it, even without a referral.

### 0:55–1:10 | Product

**On screen** — *What if your work was your introduction?*

> Tryout turns a job description into a short challenge. Candidates explain their decisions. The hiring team can start a conversation about the work. Let’s write the Tryout.

### 1:10–3:40 | Live demo

This table uses the guided demo, which fits in two and a half minutes. To present from the regular platform, follow the [five-minute run](BUILD_DAY.md#five-minute-presentation).

| Clock | Operator | Speaker |
| --- | --- | --- |
| 1:10–1:35 | Show the role, click **Generate Tryout** and review the draft. | “I’m playing the hiring team at Prosper AI. I start from the job description. A Claude agent designs the exercise and has to pass our checks before I see it.” With the offline file, or after **Use the prepared example**, say “This one is a prepared example.” |
| 1:35–2:00 | Publish inside the simulation. Upload your CV and check the match. | “Now I’m applying. This percentage tells me how many of the six keywords appear on my résumé.” |
| 2:00–2:25 | Start the Tryout and show the pilot results. | “Missed follow-ups went from 16% to 9%. First visits got slightly worse. Would you expand the calls?” |
| 2:25–2:50 | Load and submit the example, then switch to the employer. | “I’d expand follow-ups only and set a limit on extra work at reception. Here’s my decision and a short explanation.” |
| 2:50–3:20 | Play the clip. Open the CV and invite the candidate. | “As the hiring team, I have a question. How would you set that limit?” |
| 3:20–3:40 | Return as the candidate and accept. | “Two minutes ago, these people were strangers. Now they have something meaningful to talk about.” |

**If you run late**, skip video playback and opening the CV again. Keep the video attached. Protect the invitation and reply. If the browser fails, open the extracted memo, ask the audience for its decision and describe the remaining steps as a walkthrough.

### 3:40–4:15 | Business

**On screen:** *Companies pay per open role. Candidates participate for free.*

> Our proposed model is a fee per opening. The founder gets a role-specific exercise and comparable work samples for the first interview decision. AI makes it easy to polish a CV. It also makes an exercise tailored to one opening cheaper to draft. We want to test whether that saves founders enough review time to pay for it.

### 4:15–4:40 | Next step

**On screen:** *Who in this room is hiring?*

> We'd like to pilot Tryout with three startups hiring in Madrid. If you're hiring, come find us after the pitch with one open role.
>
> Someone in this room might be perfect for your team. You just haven't seen them work yet. Give them a Tryout.

**4:40–5:00** is spare time. Finish early if you can. The pilot is a proposed ask. Use a QR only if someone has tested the destination on a separate phone. Otherwise keep the in-person invitation.

## Edits to the original six slides

Keep the blue court, yellow bib and bold type. Use one sentence or decision per screen. Check readability from the back of the room.

| Original | Recommended edit |
| --- | --- |
| 1. Cover | Combine with the problem. Remove the three blocks on the right and “Get met”. |
| 2. Problem | Keep one human tension. Drop blanket claims about AI writing every CV and guaranteed replies. |
| 3. Users | Replace the lists of job titles and career stages with the founder and the applicant. |
| 4. Map | Remove the six-step diagram and small AI labels. Use the product question as the transition into the live case. |
| 5. Business | Lead with the proposed payer and unit. Keep “Sourcing finds the people. Tryout shows how they work.” for a Nova follow-up. |
| 6. Next steps | Remove the feature wishlist, “Tonight” and the placeholder link. Ask for one real opening from each pilot team. |

## Jury questions and evidence

- **Why networking?** The submission gives a stranger a concrete reason to reply. Point to the actual question and the candidate’s answer. The interview invitation is the payoff.
- **What did the Nova data change?** In the simulated kit, R023 (CTO, P25) describes relying on trusted introductions and rarely answering cold messages. That suggests a question for the pilot. Would a relevant work sample earn a response without a referral? The kit's 200 responses are simulated. Do not present them as customer interviews or market validation. If possible, ask a founder in the room what made them reply to the last stranger they interviewed.
- **What does Claude do?** An agent built with the Claude Agent SDK [designs and validates the challenge](tryout/README.md#how-claude-powers-tryout) from the job posting, in the guided run and through MCP. The clinic data in the guided run is fixed and the skill matching is local. In the full app Claude can also suggest evidence and an interview question. Open **Generated live** to show the real tool calls. The hiring team decides whom to invite.
- **Could AI do the work?** Ask the candidate to explain a trade-off and adapt the plan to a new constraint. Video and follow-up questions give the interviewer more evidence. They cannot prove authorship.
- **Why would a candidate invest time?** Show the effort and deliverable up front. Test whether a short exercise earns enough meaningful replies. Do not promise universal responses or say “No CV” during a CV-led demo.
- **How is this different from another assessment tool?** A candidate can use the Tryout to initiate contact before the first interview. Show where the work turns into a conversation.
- **How will you validate the business?** In the proposed pilot, measure reviewer time, the share of submissions receiving a personal reply and whether founders would pay for the next opening. No agreed price, signed pilots or measured savings are assumed.
