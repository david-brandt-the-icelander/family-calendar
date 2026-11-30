# Knowledge

Everything a solution knows about itself, apart from its code, is kept as documents of its zspace: intent, requirements, wanted work, decisions, promises, procedures, settings and limits. Agents write them and keep them current in the same commits as the code. The [describe-knowledge](../Skills/describe-knowledge/skill.md) skill tells an agent how, and [populate-dev](../Skills/populate-dev/skill.md) how to decide what each area needs. People read them through viewers such as the zspace-explorer.

The catalogue itself, the 25 kinds with what each holds, when to use it, what to use instead and its fields, is in [the zspace metadata standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), sections 6 and 8, and its JSON Schema is `../Zspace/zspace.schema.json`. This folder holds no copy of it, so there is one version.

## Rules

Each is a rule for the agent writing knowledge, which no checker can fully verify.

- **One owner per fact.** A fact is written once, in the most specific area it belongs to, and other records refer to it. A parent area never copies its children.
- **Absent is not none.** An area with no `backlog` document has no recorded backlog. That says nothing about whether it has work outstanding. The same goes for every kind.
- **Evidence or a label.** A record checked against the code is `source-verified`, with its `sources`. Prose nobody has checked stays `documented`. Intent stays `proposed`. A record that mixes them takes the weakest.
- **Descriptions, not readings.** Knowledge says what can be observed, built, checked or deployed. Measurements, test results, build outcomes and what is deployed right now are readings. They belong to the tools that produce them, with their own timestamps.
- **Work ends by being deleted.** A backlog record stays in the area that will own the work until a view (a feature, a capability, a use case) describes the result as true. Then it is deleted, and git and the change log keep its history. The same holds for plans, tasks and blockers once they are done.
- **Waiting is visible.** A decision that is waiting on someone is a `decisions` record with `status: open`, saying who it waits on and what it blocks. Anything else that stops work is a `blockers` record.
- **No secrets and no personal details.** Configuration names its secrets and never gives their values. Contacts are roles and channels.
- **Ids are kept.** A record that moves keeps its `id`, and every reference to it is repaired in the same commit.

## Installing and checking

Copy `../Skills/` and `../Zspace/` to `Meta/Agents/` in the target repository, and run from its root:

```bash
python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
```

A valid zspace is well-formed, not true. Whether it is true is checked by reading the sources it cites.
