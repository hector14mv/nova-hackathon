# Tryout

**Claude Community × Nova Hackathon** · Candidates show how they solve a real job problem. Employers review the work, ask questions and start a conversation.

## Run the demo

Use Node.js 22 or later. Start at the repository root on the `tryout-studio` branch.

```sh
cd tryout
npm ci
npm run dev
```

Open [Tryout](http://127.0.0.1:18432/). Use [Candidate](http://127.0.0.1:18432/#candidate), [Company](http://127.0.0.1:18432/#company) or [Both](http://127.0.0.1:18432/#both) in the same browser profile. The prepared examples work without an API key.

- **Candidate** — Open Submissions, enable Show examples and play a walkthrough. Save a project to the private portfolio.
- **Company** — Choose Prosper AI, open the Barcelona role and compare the work behind two scores.
- **Assistant** — Run `npm run --silent mcp:config` from `tryout/` for your local client settings. Review and confirm every draft in Tryout.

Use fictional data. Roles and sample submissions are unofficial. The local demo simulates verification and stores application data in the browser.

## Project guide

- [Three-minute presentation and rehearsal checklist](BUILD_DAY.md)
- [Setup, data handling, integrations and tests](tryout/README.md)
- [Team coordination](docs/team-bus.md)

The application is self-contained in [`tryout/`](tryout/). To run offline, build it with `npm run build` and open `public/index.html`. The local MCP bridge and network services require the development server.
