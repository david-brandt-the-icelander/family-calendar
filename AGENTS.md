# Agent instructions

The family calendar is one Cloudflare Worker (`src/`) with a D1 database (`migrations/`) and a static client (`public/`), served at **icelander.net/apps/z-calendar** (its old addresses, icelander.net/calendar and icelander.net/apps/calendar, answer a 301 there). Households, the people in them and their weekly schedules live here. Family dates (birthdays, anniversaries, death dates, events, pets) do not: they are friends-and-family's, asked for through the `FAF` service binding (`src/family.js`) and never stored here. Who a person is, and how they sign in, does not: that is icelander.net's login service (Google and the others), reached through the vendored `vendor/icelander-auth` and a service binding. Nothing in this repository talks to Google.

Run the tests with `scripts/ci-test.sh` (unit tests, the vendored-library check, a fresh local D1 and `wrangler dev` on :8801 with the library's stand-in sign-in and a stand-in login service for tenants (`test/accounts-mock/`), then the API in `test/itest.sh` (once with `MEMBERSHIP` "tables", once "tenants", and the move between them in `test/itest-move.sh`) and the client in a browser in `test/ui/`, Playwright; run `npx playwright install chromium` once). A change to `public/` needs a browser test that would fail without it: the API tests never draw a page.

## Rules

- **Never deploy, create the database, or run `wrangler` against anything remote** unless the owner asks. Setup is in `README.md`.
- **Every change reaches `main` through a pull request.** Work on a branch.
- **`vendor/icelander-auth/` is never edited here.** Change it in `icelander.net/packages/icelander-auth` and copy it with `sync.sh`; `test/vendored.mjs` fails if the copy differs from its stamp.
- **Everything a household can see hangs off `household_id`.** A query against people, schedules, rules or exceptions with no household above it in the join is a leak. `test/itest.sh` has a second household for no reason but to be invisible.
- **Light mode only, and no hidden information.** Everyone in a household sees everything in it. There is no "private" or "busy only" schedule, by the owner's decision.
- **No real family data, ever.** This repository is public. Names and dates in tests, fixtures, docs and commits are invented; friends-and-family is mocked by `test/faf-mock/`, which `scripts/ci-test.sh` runs in the same `wrangler dev`.
- **Family dates fail soft, sign-in fails closed.** If `FAF` is missing or fails, the calendar works and says so; nothing about sign-in ever falls back.
- **`wrangler dev` needs `--local-upstream localhost:<port>`**: the route names icelander.net, and without it `request.url` does too, which makes the library refuse its stand-in sign-in.

## Design

The approved look of the client, and the calendar import, are in `design/README.md`, with a picture of every screen in `design/screens/`. Build `public/` to it; the `.dc.html` files under `design/source/` are mockups for reference, not code to copy, and nothing in `design/` is served.

## The zspace: this repository's description of itself

The repository documents itself in its zspace, `.zazzcat-com/zspace.json`, in the directory form: one document per file, at `.zazzcat-com/parts/<id>.json` (all of them in the root area; a state diagram's file is its machine's name). The format is the zspace metadata standard (<https://github.com/david-brandt-the-icelander/cyberspace-explorer>, `docs/standard/`), and its JSON Schema is `Meta/Agents/Zspace/zspace.schema.json`.

- Read the documents before changing the code they describe. Update them in the same commit as the code, and delete one that stops applying.
- What the system does and offers goes in views (`use-case`, `user-journey`, `capability`, `feature`, `operation`); how it is built in `component`, `class`, `state` and `deployment`; who uses it in the `actor` view. What it intends, promises and needs (backlog, decisions, configuration, plan and the rest) goes in knowledge documents. Wanted work is a `backlog` record, and a question only the owner can answer is a `decisions` record with `status: open`.
- Actors are records of the `actor` view, and other documents refer to them (`.#actor/household-admin`). References are `<area>#<document>[/<record>]`; a path to this repository's own files is a locator.
- Your own fields are `x-<id>-<name>`; nothing else outside the standard's names is allowed.
- Before finishing, run the checker from the repository root, with the `jsonschema` package installed:

```bash
python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
```

The skills, the knowledge rules, the fictional example and the checker in `Meta/Agents/` come from <https://github.com/david-brandt-the-icelander/human-assisted-software-development> (`Agents/Skills`, `Agents/Knowledge`, `Agents/Examples`, `Agents/Zspace`). Change them there and copy them here.
