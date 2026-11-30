---
name: describe-deployment-diagram
description: Create or maintain a `deployment` document when documenting or changing an area's deployment architecture.
---

# Deployment diagrams

Create a diagram only where the area contains a deployable executable, service, container or package with independent deployment. Verify the project entrypoint, project file and repository deployment instructions. Show artifacts, runtime hosts, clients and actual external infrastructure with conditional dependencies labeled explicitly (`condition`). A `client` or `external-service` node that is an actor (a person in a role, or an outside system with goals of its own toward this one) carries `actor`, its reference (`.#actor/<id>`), written with the `describe-actor` skill. Distinguish in-process libraries from separate processes. Use logical host names if physical topology is unspecified. Include protocols when supported by source, but do not invent servers, addresses, ports, replicas or deployment guarantees. An artifact's `source` is what it is built from, and `deployedTo` the node it runs on. Do not execute deployment commands or start infrastructure to document it. Work bottom up; keep stable ids and concise descriptions.

## Where it goes and how to check it

Write a document of kind `deployment` in the repository's zspace: `.zazzcat-com/parts/<area>/deployment.json`, with the root area's directly in `parts/`. The area is the part of the system the document is about (usually a folder, `.` for the root). If `.zazzcat-com/zspace.json` does not exist, create it first: `{ "$schema": "<the schema URL in the standard>", "zspace": 1, "draft": 6, "name": "<the system>", "documents": { "directory": "parts" } }`. Fields, ids and references are as in [the standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), section 7.4; its section 6 says when to use this kind and when another. Paths in `sources` are locators from the system's root, and a reference to another document is `<area>#<document>[/<record>]`. Your own fields are `x-<id>-<name>`, nothing else.

[Agents/Examples/parts/src/ExampleWorker/deployment.json](../../Examples/parts/src/ExampleWorker/deployment.json) is a fictional example, not evidence about this system (in a repository that has copied the skills, it is under `Meta/Agents/Examples/`). Run `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json` from the repository root, with `jsonschema` installed; it checks the shape and that ids and references resolve. A document that passes is well-formed, not true: read the claims against the sources. No secrets, configuration values or method bodies, and do not run the system or its infrastructure to document it. Update the document in the same commit as the code, and delete it when it stops applying.
