---
name: describe-knowledge
description: Create or maintain an area's knowledge documents (vision, requirements, backlog, plan, decisions, blockers, contracts, verification, delivery, configuration, observability, runbooks and the rest) when recording what a solution knows about itself, intends, or is waiting on.
---

# Knowledge documents

A knowledge document holds one kind of knowledge about one area of the system: `.zazzcat-com/parts/<area>/<kind>.json` in the repository's zspace, the root area's directly in `parts/`. [The standard](https://zazzcat.com/pearls/zspace-metadata-standard.md) lists the kinds, what each holds and when to use it (sections 6 and 8.2), and their fields (8.3). Read the entries of each kind you write, and its fictional example in [Agents/Examples/parts/](../../Examples/parts/) (in a repository that has copied the skills, `Meta/Agents/Examples/`), before writing. The examples show the shape; they are not evidence about the system in front of you.

## Choosing the kind and the area

- Write a kind only when there is something of that kind to say. No empty documents, no placeholders. A missing document means nothing is recorded, not that there is nothing.
- Put each fact in the most specific area it is about, once. Other records refer to it with a `relationship`; a parent never copies its children. What is about the whole solution (vision, stakeholders, roadmap, plans across areas) goes in the root area, `.`. What an area is for, and where its boundaries are, is its `area` document.
- Wanted work is a `backlog` record in the area that will own it, whether it is a feature request, a defect, debt or anything else. A defect needs the expected and the actual behavior; debt needs the compromise the code shows; a feature request needs an actual proposal. That something is missing is not, on its own, any of these.
- A decision waiting on someone is a `decisions` record with `status: open`, naming who it waits on (`waitingOn`) and what it blocks. Anything else that stops work is a `blockers` record. Never leave a question only in a chat or a commit message.
- What the code does is described by the views of the other skills (diagrams, features, capabilities, operations, use cases, journeys, actors). Knowledge documents hold what those do not: intent, constraints, promises, procedures, settings and signals. Link to the views; do not restate them.

## Writing a record

- Every record has an `id` unique in the document, a `title` and a `summary` a person reads first. Put the full explanation in `details`, as Markdown (a link whose target is a reference, such as `[its decisions](api#decisions)`, links to that document or record), but keep inventories, steps, criteria and signals in the kind's own typed fields rather than in prose.
- Fill in `origin` for intended work: who or what asked, when, and where (a sentence, or an object with `kind`, `by`, `date`, `reference`). Roles, never personal names or addresses.
- Set `evidenceStatus` for the whole record: `source-verified` only when you checked its substance against the code, and then cite the files and symbols in `sources`; `documented` for prose nobody checked; `proposed` for intent. A record that mixes them takes the weakest, or is split.
- Fields the standard does not name are errors. If you have something more to record, name it `x-<id>-<name>`, where `<id>` is an id that is yours and yours alone.
- Use `links` for anything else useful (designs, tickets, conversations, documents: a URL, or a locator in the system), and `relationships` for links to other records: `{ "relation", "ref" }`, such as `{ "relation": "depends-on", "ref": "api#backlog/retry" }`, or `path` for something in the system that is not a record. Read the relation literally: a verification record `verifies` its subject, a task is `part-of` its plan, a decision `blocks` what waits on it.
- Keep ids when a record moves; change the area and repair every reference to it in the same commit.

## Particular kinds

- **configuration**: trace each setting from where it is read: its default, validation, scope, whether it is secret, and when a change takes effect (at startup, per use, on reload or at first use). Record it at the area that owns its meaning, and link the areas that only pass it on. Never write a secret's value, not even as an example or default.
- **observability**: follow a signal from where it is emitted to where it is stored and who can read it. Record its real name, meaning, unit, dimensions, cadence, retention and what it deliberately leaves out. A logging call does not prove the signal is always emitted or kept; read the conditions. Readings themselves (numbers, dashboards, results) are not knowledge.
- **contracts** and **versions**: a contract is what something outside the area relies on; say what may change and what may not. Keep application releases, contract versions and stored-format versions as separate records.
- **verification**: the criteria and the checks (automated, with the test's path and symbol, or manual, with what a person does). Test results are readings and stay with the tools that produce them.
- **runbooks**: steps a person or agent can follow as written, and how to tell they worked. Use `purpose: setup` for getting a working copy running.
- **Work ends by being deleted.** When a backlog record is done and a view describes the result, delete it; likewise plans, tasks and blockers once finished, and open decisions once taken (record the decision itself if it is still worth knowing). Git keeps the history.

## Checking

Run from the repository root, with `jsonschema` installed:

```bash
python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
```

It checks every document against the schema, that ids are unique, and that every reference resolves. A document that passes is well-formed, not true: read each `source-verified` record against the sources it cites. Update knowledge documents in the same commit as the code or decision they describe.
