# Agent skills

Skills that tell an agent how to do one particular job in a repository: write a document of one kind into the repository's zspace. A skill is a folder with a `skill.md`, a short Markdown file whose front matter gives the skill's `name` and a one-line `description` an agent can match a task against, followed by a page of instructions. Both Claude Code and Codex read this format.

A **zspace** describes a system: its parts, how they connect, what it does for whom, and what is known about it. Its format, its JSON Schema and the kinds of document are defined by [the zspace metadata standard](https://zazzcat.com/pearls/zspace-metadata-standard.md); the skills do not repeat it. They say how to read the evidence for each kind and what to leave out. The standard's section 6 says which kind to write for what, and sections 7 and 8 say when to use each and what to use instead.

## The skills

| Skill | Use it when | Writes |
| --- | --- | --- |
| [describe-component-diagram](describe-component-diagram/skill.md) | An area is a cohesive capability, adapter, boundary or subsystem | a `component` document |
| [describe-class-diagram](describe-class-diagram/skill.md) | An area declares more than one class | a `class` document |
| [describe-state-diagram](describe-state-diagram/skill.md) | An area implements a state machine; one document per machine | a `state` document |
| [describe-deployment-diagram](describe-deployment-diagram/skill.md) | An area contains something deployed on its own | a `deployment` document |
| [describe-use-case](describe-use-case/skill.md) | An actor reaches a goal through an area's code | a `use-case` document |
| [describe-user-journey](describe-user-journey/skill.md) | Documentation or code shows a person's experience over time | a `user-journey` document |
| [describe-capability](describe-capability/skill.md) | An area can do something for someone, and the code says who may ask | a `capability` document |
| [describe-feature](describe-feature/skill.md) | An area offers behavior with an outcome and limits | a `feature` document |
| [describe-operation](describe-operation/skill.md) | An area exposes callable entrypoints | an `operation` document |
| [describe-actor](describe-actor/skill.md) | A use case, journey or diagram names an outside actor | the `actor` document |
| [describe-knowledge](describe-knowledge/skill.md) | There is intent, wanted work, a decision, a blocker, a contract, a check, a setting, a signal, a procedure or a limit to record | a knowledge document of one of the 25 kinds |
| [populate-dev](populate-dev/skill.md) | A zspace is to be written, brought up to date, or assessed and planned | the documents the other skills write |

Each document is written to `.zazzcat-com/parts/<area>/<id>.json` of the repository's zspace, in the directory form (one document per file), with the entry document `.zazzcat-com/zspace.json`. Diagrams are drawn bottom up: an area's component diagram lists its direct children and refers to their diagrams, so the tree of areas is the tree of components. Each document records the source paths and symbols it was derived from, so a reviewer can verify it. Documents change in the same commit as the code and are deleted, not kept, when they stop applying. The rules in the skills are mostly about what not to write: no invented transitions, servers or ports, no component per namespace, no method bodies, credentials or configuration values, and no running the application to document it.

## Installing in a repository

1. Copy the skill folders to `Meta/Agents/Skills/`, `../Zspace/` to `Meta/Agents/Zspace/` (the schema and the checker) and, if you want the fictional example, `../Examples/` to `Meta/Agents/Examples/`.
2. Add to the top-level `AGENTS.md` a concise statement of when to use the skills, for example:

   ```markdown
   ## The zspace

   This repository describes itself in its zspace, `.zazzcat-com/zspace.json`, in the directory form: one
   document per file at `.zazzcat-com/parts/<area>/<id>.json`, as the zspace metadata standard defines
   (https://zazzcat.com/pearls/zspace-metadata-standard.md), using the skills under `Meta/Agents/Skills/`.
   Use `populate-dev` to decide what an area needs, and the `describe-*` skills to write it. Read an area's
   documents before changing it, update them in the same commit as the code, and run
   `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` before finishing.
   ```
3. Make `CLAUDE.md` a pointer to `AGENTS.md`, so Claude and Codex read one set of instructions:

   ```markdown
   Read `AGENTS.md`. It is the single set of instructions for every agent working in this repository.
   ```
4. Run the checker from the repository root, with the `jsonschema` package installed:

   ```bash
   python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
   ```

Schema validity shows a document is well-formed, not that it is true; truth is checked by an agent reading the sources the document cites.

## Writing a new skill

One folder, one `skill.md`, one job. Say when to use it, what goes in, what stays out, and how to check the result. Point at the standard for fields and kinds instead of repeating them, and add a fictional example document to `../Examples/`, saying in its description that it is fictional so an agent does not take it as evidence about the system in front of it. Keep it to a page: skills are read on every task they apply to.
