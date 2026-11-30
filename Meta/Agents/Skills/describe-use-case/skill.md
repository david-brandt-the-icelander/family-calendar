---
name: describe-use-case
description: Create or maintain a `use-case` document when documenting or changing what an actor does, step by step, with a system or area.
---

# Use cases

A use case is an actor's goal and the interaction needed to reach it. Describe them in one `use-case` document per area: one record per goal an actor pursues through code in that area, with the actor, the `goal`, the `preconditions` and observable `postconditions`, a `flow` of steps in order, and `alternatives`, each branching off a step (`atStep`) with the condition and the outcome. A step names who acts (`participantKind` is `actor` for a person or outside system, with its `actorRef`, and `system` for the code), what they do, and the sources it was read from.

A use case needs an identifiable actor, a goal, a flow the code implements, preconditions and postconditions. One create, read, update or delete method is not a use case. Alternatives are the branches the code has: errors, rejections, early exits. Do not invent a step to complete an expected story, and do not invent personas, motives or screens. Steps run by code in another area are linked through `relatedViews`, not written here. Link the operations the steps call, the capability and the features they serve, and the journeys they are part of.

These views overlap and are not a hierarchy. A capability organizes what an area can do; an operation is one way in; a feature is behavior the product offers; a use case is one actor's goal, step by step; a user journey is a person's experience over time, across use cases. An area may need several of them, or none.

Read the child areas' documents first, then the area's own source, its public interfaces and the code that wires it together, bottom up, leaving out build output and third-party code. Write the view in the area that owns the behavior, not in the nearest ancestor; a grouping area gets one only when its own code establishes it. If nothing establishes this kind, write nothing: no placeholder documents. Every record cites the files and exact symbols that establish it (`sources`, and so does every step, stage and alternative that has them), may say more in `details` (Markdown, with reference links to other documents), and may carry an `evidenceStatus`. A related view (`relatedViews`: `{ "ref", "relationship" }`) must exist and be related by evidence; never copy a child's internals into its parent: link to them.

## Actors

Every record names its primary actor in `actorRef`, a reference to a record of the `actor` view (`.#actor/<id>`), written with the [describe-actor](../describe-actor/skill.md) skill. Other people and outside systems that take part are `supportingActors`, each with its `actorRef`. Keep the actor's role as the code knows it; whether they are signed in, or allowed, is a precondition, not a different actor. The area's own code, pages and services are the system, never actors. When a use case or journey is added or deleted, add or remove it from the actor's `goals`.

## Where it goes and how to check it

Write a document of kind `use-case` in the repository's zspace: `.zazzcat-com/parts/<area>/use-case.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), sections 7.5 and 7.11; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/use-case.json](../../Examples/parts/src/ExampleWorker/use-case.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
