---
name: describe-state-diagram
description: Create or maintain `state` documents when documenting or changing implemented state machines.
---

# State diagrams

Create one document per implemented state machine, and give it the machine's name as its `id` (preferably the owning class's: `Order`, `ExampleWorker.Worker`), so the file is `.zazzcat-com/parts/<area>/<machine>.json`. Identify persistent or derived state, the initial state (`initialState`), events (`trigger`), guards and actions from executable branches and writes. Model orthogonal lifecycles separately or use descriptive suffixes for multiple machines in a class. Include rejection, retry and self transitions when relevant. An enum, a class named State, CRUD operations, a polling loop or a workflow alone is not proof of a state machine. Do not invent a transition to complete an expected lifecycle. Explain abstractions and the scope of machine state, including externally owned transitions. Every transition endpoint and the initial state must name a declared state. Work bottom up; keep stable ids and concise descriptions.

## Where it goes and how to check it

Write a document of kind `state` in the repository's zspace: `.zazzcat-com/parts/<area>/<machine>.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), section 7.3; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/ExampleWorker.Worker.json](../../Examples/parts/src/ExampleWorker/ExampleWorker.Worker.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
