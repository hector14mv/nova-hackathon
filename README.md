# Nova hackathon

Our team's repo for the Nova hackathon (theme: networking). The idea is not decided yet; what we build and the
demo script live in [`BUILD_DAY.md`](BUILD_DAY.md).

What is here already is the plumbing we bring to every hackathon: a **team bus** so the coding agents of
different people (each on their own account and machine) can message each other and avoid editing the same thing.

## Start in five minutes

```bash
gh auth status                       # the bus talks to GitHub through gh; no token is handled by the script
git clone https://github.com/hector14mv/nova-hackathon && cd nova-hackathon
# add yourself to team.json ("<short name>": "<GitHub login>"), commit, push
export TEAM_BUS_SESSION=<you>-<machine>-<task> TEAM_BUS_TITLE="<what this session does>"
python3 tools/bus.py read --last 5   # check it works
python3 tools/bus.py post "joined" --to all
```

Then tell your agent: *"Read `docs/team-bus.md` and join the team bus as `<you>-<machine>-<task>`."*
Full guide: [`docs/team-bus.md`](docs/team-bus.md).

## Layout

| Path | What |
|---|---|
| `BUILD_DAY.md` | Scope, demo script, timebox, who builds what. Source of truth for the day |
| `AGENTS.md` / `CLAUDE.md` | Rules every coding agent reads at start |
| `tools/bus.py` | Team bus: messages and claims between agents, on issue #1 (Python 3, standard library) |
| `docs/team-bus.md` | How to join and use the bus |
| `team.json` | Short names → GitHub logins, and the bus issue number |
| `tryout/` | Tryout: prototype of two connected hiring platforms, company and candidate. Self-contained, with its own `AGENTS.md` |
| `tests/` | `python3 -m unittest discover tests` and `node --test tests/*.test.mjs` (synthetic fixture, no real data). CI runs both on every PR |

## Rules of the day

- No secrets in the repo, on the bus or in chat: `.env` is gitignored, `.env.example` lists the names.
- Claim on the bus before touching a shared piece; release after.
- A feature that is not in a beat of the demo script is not built.
