---
name: describe-user-journey
description: Create or maintain a `user-journey` document when documenting or changing a person's experience over time with the system, across use cases and touchpoints.
---

# User journeys

A user journey is a person's broader experience over time while pursuing a goal, possibly across several use cases, capabilities and touchpoints. Describe them in one `user-journey` document per area: one record per journey, with the `persona` (the actor's role), its `actorRef`, the `goal`, and `stages` in order, each with its `context`, the `touchpoint` (the page, message, device or person the actor meets), the `action` and the `outcome`, and the sources that establish it.

A journey needs evidence of a human experience over time: product requirements, acceptance scenarios, documentation written for the people who use the system, or an implemented experience such as a sequence of pages the code leads a person through. A request pipeline, a polling loop, a machine workflow or a guessed sequence of admin screens is not a journey. Record only the context and outcomes the evidence shows; leave out feelings, durations and research nobody did. It is fine for no area to have one. Write it in the area that owns the experience, usually the one that serves the touchpoints, and link the use cases behind its stages with `relatedViews`.

These views overlap and are not a hierarchy. A capability organizes what an area can do; an operation is one way in; a feature is behavior the product offers; a use case is one actor's goal, step by step; a user journey is a person's experience over time, across use cases. An area may need several of them, or none.

Read the child areas' documents first, then the area's own source, its public interfaces and the code that wires it together, bottom up, leaving out build output and third-party code. Write the view in the area that owns the behavior, not in the nearest ancestor; a grouping area gets one only when its own code establishes it. If nothing establishes this kind, write nothing: no placeholder documents. Every record cites the files and exact symbols that establish it (`sources`, and so does every step, stage and alternative that has them), may say more in `details` (Markdown, with reference links to other documents), and may carry an `evidenceStatus`. A related view (`relatedViews`: `{ "ref", "relationship" }`) must exist and be related by evidence; never copy a child's internals into its parent: link to them.

## Actors

Every record names its primary actor in `actorRef`, a reference to a record of the `actor` view (`.#actor/<id>`), written with the [describe-actor](../describe-actor/skill.md) skill. Other people and outside systems that take part are `supportingActors`, each with its `actorRef`. Keep the actor's role as the code knows it; whether they are signed in, or allowed, is a precondition, not a different actor. The area's own code, pages and services are the system, never actors. When a use case or journey is added or deleted, add or remove it from the actor's `goals`.

## Where it goes and how to check it

Write a document of kind `user-journey` in the repository's zspace: `.zazzcat-com/parts/<area>/user-journey.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), sections 7.6 and 7.11; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/user-journey.json](../../Examples/parts/src/ExampleWorker/user-journey.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
