---
name: describe-capability
description: Create or maintain a `capability` document when documenting or changing what an area can do and who may ask for it.
---

# Capabilities

A capability is a coherent area of what the system can do, organized around a domain responsibility, a device or an outside service, with a set of related operations through which it is reached. Describe them in one `capability` document per area: one record per capability, named as a noun phrase (`name`), with its `responsibility` in a sentence, who may use it (`access`, one line per rule, as the code enforces it; if nothing checks, say so) and the `operations` through which it is reached, as source and symbol, at the boundary that owns them.

A capability needs both a cohesive responsibility and a callable interface. An adapter, a namespace, a collection of models, a scheduler wrapper or an area that only wires things together is not one on its own. Do not make one per class, and do not call every method a capability. Link the features that make it up, the operations that expose it and the use cases that use it with `relatedViews`.

These views overlap and are not a hierarchy. A capability organizes what an area can do; an operation is one way in; a feature is behavior the product offers; a use case is one actor's goal, step by step; a user journey is a person's experience over time, across use cases. An area may need several of them, or none.

Read the child areas' documents first, then the area's own source, its public interfaces and the code that wires it together, bottom up, leaving out build output and third-party code. Write the view in the area that owns the behavior, not in the nearest ancestor; a grouping area gets one only when its own code establishes it. If nothing establishes this kind, write nothing: no placeholder documents. Every record cites the files and exact symbols that establish it (`sources`, and so does every step, stage and alternative that has them), may say more in `details` (Markdown, with reference links to other documents), and may carry an `evidenceStatus`. A related view (`relatedViews`: `{ "ref", "relationship" }`) must exist and be related by evidence; never copy a child's internals into its parent: link to them.

## Where it goes and how to check it

Write a document of kind `capability` in the repository's zspace: `.zazzcat-com/parts/<area>/capability.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), sections 7.7 and 7.11; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/capability.json](../../Examples/parts/src/ExampleWorker/capability.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
