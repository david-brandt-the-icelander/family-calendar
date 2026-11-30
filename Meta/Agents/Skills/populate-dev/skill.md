---
name: populate-dev
description: Populate, reconcile or assess a repository's zspace from source evidence, choosing for each area which diagrams, behavior views and knowledge documents it needs and routing each to its describe-* skill. Use it to document a repository, bring its zspace up to date after changes, or plan that work.
---

# Populating the zspace

This skill decides what each area needs; the `describe-*` skills say how to write each document. Read [`../README.md`](../README.md) for the skills, and [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), section 6, for the kinds and when to use each, before starting. Read the existing zspace (`.zazzcat-com/zspace.json` and the documents under `.zazzcat-com/parts/`) before writing anything new; if there is none, the first document creates `zspace.json` (the skills say how).

## Choosing what each area needs

Work bottom up: an area's children are assessed before the area itself, so a parent can link to what its children say instead of repeating it. Leave out `.git`, dependencies, build output and generated code. For each area (a folder, a namespace, a project), read its source, its public entrypoints, the code that wires it together and its tests, and decide which of these the evidence establishes:

| Evidence in the area | Write, with its skill |
| --- | --- |
| A maintained area with a purpose of its own | an `area` document ([describe-knowledge](../describe-knowledge/skill.md)) |
| A cohesive capability, adapter, boundary or subsystem | a component diagram |
| More than one class declared in the area itself | a class diagram |
| A state machine | one state diagram per machine |
| Something deployed on its own | a deployment diagram, and `delivery` and `pipeline` documents |
| Callable entrypoints | operations, and the capability they belong to |
| Behavior the product offers | features |
| An actor's goal, step by step | use cases, and the actor's record in the `actor` view |
| A person's experience over time, in documentation or the code | a user journey |
| Settings read, signals emitted, promises to outside code, procedures, tests, known limits | `configuration`, `observability`, `contracts`, `runbooks`, `verification`, `limitations` |
| Intent, wanted work, open questions | `vision`, `requirements`, `backlog`, `plan`, `decisions`, `blockers` and the rest, where the owner or the repository's documents state them |

A search finds candidates; one match does not justify a document. Most areas need few of these, and some need none beyond `area`. These kinds overlap and are not a sequence: there is no need for every area to have a capability, a feature and a use case.

## Writing

- Verify each substantive claim against the implementation, its configuration, its authorization and its tests. That a file exists verifies nothing. Cite exact symbols where the code supports the statement, and mark what you did not check `documented` or `proposed`.
- Keep existing ids, history and origins. Moving a record changes its area and the references to it; repair every reference in the same commit.
- Consolidate duplicates at the one area that owns the fact, and refer to it from elsewhere.
- Do not invent intent. A vision, a requirement or a backlog record comes from the owner, the repository's documents or the code's own evidence (an unhandled case, a compromise it states), and its `origin` says which.
- Keep readings out: test results, measurements, what is deployed now.
- No secrets, personal details, configuration values or method bodies.

## Assessing and planning

When asked for an assessment or a plan rather than the documents, inspect the tree and list: the existing documents to update, the missing documents to add, and the candidates that need a person's judgement, each with its evidence and how anyone can tell it is done. Keep confirmed gaps apart from optional improvements and from work already done. Do not carry out the plan because this skill is active. If the plan is to be kept, write it as a `plan` document in the root area, with its backlog records in the areas that will own them.

## Checking

Run the checker from the repository root, with `jsonschema` installed, and fix what it reports:

```bash
python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
```

Passing shows the documents are well-formed and their references resolve, not that they are true, complete or that their relationships point the right way. Read the result against the sources before finishing. Do not run the system or its infrastructure to document it.
