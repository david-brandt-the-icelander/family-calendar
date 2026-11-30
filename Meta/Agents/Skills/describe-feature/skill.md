---
name: describe-feature
description: Create or maintain a `feature` document when documenting or changing the behavior an area offers, its outcome and its limits.
---

# Features

A feature is a distinct behavior or facility the product offers; it may use several operations and span capabilities. Describe them in one `feature` document per area: one record per feature, with the `behavior` in the present tense, the `outcome` for the person or system that uses it, the `constraints` that limit it (quotas, ordering, retries, who is excluded; an empty list when the code has none) and where it is `implementation`, as source and symbol: the orchestration, configuration and entrypoints that carry it out.

A command name, a persistence implementation, a transport adapter or a group of data types is not a feature on its own. State only what the code does today. A feature somebody wants and the code does not have is a `backlog` record (see [describe-knowledge](../describe-knowledge/skill.md)), never a record here. Link the capability it belongs to, the operations it calls and the use cases that exercise it with `relatedViews`, rather than repeating their contents.

These views overlap and are not a hierarchy. A capability organizes what an area can do; an operation is one way in; a feature is behavior the product offers; a use case is one actor's goal, step by step; a user journey is a person's experience over time, across use cases. An area may need several of them, or none.

Read the child areas' documents first, then the area's own source, its public interfaces and the code that wires it together, bottom up, leaving out build output and third-party code. Write the view in the area that owns the behavior, not in the nearest ancestor; a grouping area gets one only when its own code establishes it. If nothing establishes this kind, write nothing: no placeholder documents. Every record cites the files and exact symbols that establish it (`sources`, and so does every step, stage and alternative that has them), may say more in `details` (Markdown, with reference links to other documents), and may carry an `evidenceStatus`. A related view (`relatedViews`: `{ "ref", "relationship" }`) must exist and be related by evidence; never copy a child's internals into its parent: link to them.

## Where it goes and how to check it

Write a document of kind `feature` in the repository's zspace: `.zazzcat-com/parts/<area>/feature.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), sections 7.8 and 7.11; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/feature.json](../../Examples/parts/src/ExampleWorker/feature.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
