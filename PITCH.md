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

2. Extract `tryout/demo/Tryout-demo.zip`. Open the extracted `Tryout.html` in Chrome, select English and open the guided demo. Check audio and rehearse offline through the accepted invitation. Restart before presenting. Keep the demo open next to the slides. Reloading clears the run.
3. Use the built-in [CV](tryout/src/demo/CV-Lucia-Vega.pdf), [decision memo](tryout/src/demo/Decision-Lucia-Vega.pdf) and video. The guided upload expects that exact CV. The case and interview are fictional. Labhouse is not a partner. No live API key is needed.
4. If two people present, let one speak while the other drives the same laptop. Agree on “Let's meet Lucía” as the switch cue. If slides are unavailable, open on Lucía's CV and use the same spoken lines.

## Stage script

### 0:00–0:35 | Problem

**On screen:** Tryout yellow bib on blue. *Would you hire Lucía?*

> You're hiring your first product analyst. Lucía knows SQL and has worked on experiments. Would you hire her? What would you want to see before you decide?
>
> Lucía has a problem too. She doesn't know anyone on your team. How does she get you to reply?

Pause for a beat. Keep the same two people throughout.

### 0:35–0:55 | Users

**On screen:** Two bibs. *Startup founder hiring an analyst* and *Lucía Vega, product analyst looking for an introduction*.

> We're starting with small startups in Spain where the founder still does the hiring. The founder needs to see how someone thinks. Lucía needs a way to show it, even without a referral.

### 0:55–1:10 | Product

**On screen:** *What if your work was your introduction?*

> Tryout turns a job description into a short challenge. Candidates explain their decisions. The hiring team can start a conversation about the work. Let's meet Lucía.

### 1:10–3:40 | Live demo

| Clock | Operator | Speaker |
| --- | --- | --- |
| 1:10–1:35 | Choose the prepared CV. Show the matched skills and open the Labhouse Product Data Analyst challenge. | “This is a fictional application. Lucía's experience with SQL and experiments brings her to a question this team needs to answer.” |
| 1:35–2:00 | Show the welcome screen experiment. Pause for a show of hands. | “Each version had a thousand installs. Activation went from 24% to 29%. Paid subscriptions went from 38 to 36. Hands up if you'd ship the new screen.” |
| 2:00–2:25 | Load the prepared memo and clip. Submit the application. | “Lucía would wait. A new campaign brought in 65% of the new version's traffic. She wants to compare the screens separately for paid and organic visitors.” |
| 2:25–2:55 | Switch to the employer. Play a few seconds of the video, pause it and open the memo. | “Here's what caught my attention. She spotted a possible explanation for the numbers and designed a way to test it.” |
| 2:55–3:20 | Send the proposed interview invitation with the question about the next experiment. | “I already know what I want to ask her. How would she set up that second test?” |
| 3:20–3:40 | Return as Lucía. Accept and leave her reply on screen. | “Two minutes ago, these people were strangers. Now they have something meaningful to talk about.” |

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
| 3. Users | Replace the lists of job titles and career stages with the founder and Lucía. |
| 4. Map | Remove the six-step diagram and small AI labels. Use the product question as the transition into the live case. |
| 5. Business | Lead with the proposed payer and unit. Keep “Sourcing finds the people. Tryout shows how they work.” for a Nova follow-up. |
| 6. Next steps | Remove the feature wishlist, “Tonight” and the placeholder link. Ask for one real opening from each pilot team. |

## Jury questions and evidence

- **Why networking?** The submission gives a stranger a concrete reason to reply. Point to the actual question and Lucía's answer. The interview invitation is the payoff.
- **What did the Nova data change?** In the simulated kit, R023 (CTO, P25) describes relying on trusted introductions and rarely answering cold messages. That suggests a question for the pilot. Would a relevant work sample earn a response without a referral? The kit's 200 responses are simulated. Do not present them as customer interviews or market validation. If possible, ask a founder in the room what made them reply to the last stranger they interviewed.
- **What does Claude do?** In the [full app](tryout/README.md), it can draft a challenge from a job posting and suggest evidence and an interview question from written work and skills. The guided run uses prepared materials and local matching. Show a live model call only if tested and available. The hiring team decides whom to invite.
- **Could AI do the work?** Ask the candidate to explain a trade-off and adapt the plan to a new constraint. Video and follow-up questions give the interviewer more evidence. They cannot prove authorship.
- **Why would a candidate invest time?** Show the effort and deliverable up front. Test whether a short exercise earns enough meaningful replies. Do not promise universal responses or say “No CV” during a CV-led demo.
- **How is this different from another assessment tool?** A candidate can use the challenge to initiate contact before the first interview. Show where the work turns into a conversation.
- **How will you validate the business?** In the proposed pilot, measure reviewer time, the share of submissions receiving a personal reply and whether founders would pay for the next opening. No agreed price, signed pilots or measured savings are assumed.
