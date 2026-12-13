# Tryout

**Claude Community × Nova Hackathon** · Candidates show how they solve a real job problem. Employers review the work, ask questions and start a conversation.

**Presenting today?** Open the [five-minute pitch, live demo cues and jury Q&A](PITCH.md) for a solo or two-person run.

## Run the demo

Use Node.js 22 or later. Start at the repository root on the `tryout-studio` branch.

```sh
cd tryout
npm ci
npm run dev
```

Open [the five-minute demo](http://127.0.0.1:18432/#demo). Start as Prosper AI, let the Claude agent generate a challenge for an AI Product Manager, then switch to the [candidate journey](BUILD_DAY.md). Upload your résumé, see the skill match and send a fictional application. Live generation needs `ANTHROPIC_API_KEY` or a Claude Code login on this computer. Without them the demo continues with a labelled prepared example. No Tryout account or camera is needed. Nothing is sent to Prosper AI.

For a presentation without Wi-Fi, run `npm run demo` in `tryout/`. Extract `demo/Tryout-demo.zip` and open `Tryout.html` in Chrome. The kit includes a [one-page speaker guide](tryout/src/demo/Guion-Prosper.pdf), [CV](tryout/src/demo/CV-Lucia-Vega.pdf) and [decision memo](tryout/src/demo/Decision-Prosper-es.pdf). Use the built-in video or attach your own. Reload to rehearse again without affecting other profiles.

## Explore the full product

- [Candidate](http://127.0.0.1:18432/#candidate) — Find a role, submit work with video, keep a project privately and meet peers.
- [Company](http://127.0.0.1:18432/#company) — Review four fictional applicants for the Prosper AI Barcelona role, inspect the work and invite a candidate.
- [Both](http://127.0.0.1:18432/#both) — Publish and respond from two panes in the same browser profile.
- **Assistant** — Run `npm run --silent mcp:config` from `tryout/` for your local client settings. Review and confirm every draft in Tryout.

Use fictional data. The local demo simulates verification and stores regular application data in the browser.

## Project guide

- [How Claude powers Tryout: agent, tools, MCP and what is simulated](tryout/README.md#how-claude-powers-tryout)
- [Five-minute presentation and rehearsal checklist](BUILD_DAY.md)
- [Setup, data handling, integrations and tests](tryout/README.md)
- [Team coordination](docs/team-bus.md)

The application is self-contained in [`tryout/`](tryout/). To run offline, build it with `npm run build` and open `public/index.html`. The local MCP bridge and network services require the development server.
