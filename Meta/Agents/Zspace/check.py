"""Check a zspace: shape (the JSON Schema) and integrity.

Copied from the zspace metadata standard, version 1, draft 6 (https://zazzcat.com/pearls/zspace-metadata-standard.md),
where it is the reference validator. The standard is the source: change it there and copy it here. The schemas are
found next to this script.

Usage: python3 check.py <path to zspace.json> [--json]

Needs the `jsonschema` package. Prints one problem per line and exits 1 if there is any.
Evidence checks (do the cited files exist?) are not made: locators need not resolve.
"""
import json
import sys
from collections import Counter
from pathlib import Path

from jsonschema import Draft202012Validator
from referencing import Registry, Resource

HERE = Path(__file__).resolve().parent
ENTRY = json.loads((HERE / "zspace.schema.json").read_text())
DOCUMENT = json.loads((HERE / "document.schema.json").read_text())
REGISTRY = Registry().with_resources([(s["$id"], Resource.from_contents(s)) for s in (ENTRY, DOCUMENT)])
ENTRY_V = Draft202012Validator(ENTRY, registry=REGISTRY)
DOCUMENT_V = Draft202012Validator(DOCUMENT, registry=REGISTRY)
FILE_V = Draft202012Validator({"$ref": ENTRY["$id"] + "#/$defs/documentFile"}, registry=REGISTRY)
EMBEDDED_V = Draft202012Validator({"$ref": ENTRY["$id"] + "#/$defs/embeddedDocument"}, registry=REGISTRY)
# Arrays whose items have an id that a reference can name, and arrays whose ids must be unique.
RECORDS = ("entities", "components", "types", "states", "nodes")
UNIQUE = RECORDS + ("artifacts", "flow", "stages")
NODE_KINDS = {"process", "host", "database", "cache", "external-service", "client"}


def where(error):
    return "/".join(str(p) for p in error.absolute_path) or "(document)"


def read(path, problems):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError) as error:
        problems.append(f"{path}: cannot read: {error}")


def gather(entry_path, entry, problems):
    """The documents of a zspace as (place, document, is_file)."""
    base = entry_path.parent
    listed = entry.get("documents", [])
    out = []
    if isinstance(listed, dict):
        root = base / listed["directory"]
        if not root.is_dir():
            problems.append(f"documents: directory {listed['directory']} does not exist")
            return out
        for path in sorted(root.rglob("*.json")):
            doc = read(path, problems)
            if not isinstance(doc, dict):
                if doc is not None:
                    problems.append(f"{path}: not a JSON object")
                continue
            relative = path.relative_to(root).with_suffix("")
            area = "." if len(relative.parts) == 1 else "/".join(relative.parts[:-1])
            if doc.get("area", area) != area:
                problems.append(f"{path}: area {doc['area']!r} disagrees with its place {area!r}")
            if doc.get("id", relative.parts[-1]) != relative.parts[-1]:
                problems.append(f"{path}: id {doc['id']!r} disagrees with its place {relative.parts[-1]!r}")
            doc.setdefault("area", area)
            doc.setdefault("id", relative.parts[-1])
            out.append((str(path), doc, True))
        return out
    for index, item in enumerate(listed):
        if isinstance(item, dict) and "file" in item:
            path = base / item["file"]
            doc = read(path, problems) if path.is_file() else problems.append(f"documents/{index}: file {item['file']} does not exist")
            if isinstance(doc, dict):
                out.append((str(path), doc, True))
            elif doc is not None:
                problems.append(f"{path}: not a JSON object")
        else:
            out.append((f"documents/{index}", item, False))
    return out


def references(node, place):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in ("ref", "diagram") and isinstance(value, str):
                yield place, "ref", value
            elif key == "actorRef" and isinstance(value, str):
                yield place, "ref", value
            elif key == "actor" and isinstance(value, str) and ("responsibility" in node or node.get("kind") in NODE_KINDS):
                yield place, "ref", value  # on a component or node `actor` is a reference; elsewhere it is a name to show
            else:
                yield from references(value, place)
    elif isinstance(node, list):
        for item in node:
            yield from references(item, place)


def check(entry_path):
    entry_path = Path(entry_path).resolve()
    problems = []
    entry = read(entry_path, problems)
    if not isinstance(entry, dict):
        return problems
    # The entry's own fields here; each document is checked on its own below, so its errors are not repeated.
    listed = entry.get("documents")
    shell = {**entry, "documents": [] if isinstance(listed, list) else listed}
    problems += [f"entry: {where(e)}: {e.message[:200]}" for e in ENTRY_V.iter_errors(shell)]
    if not isinstance(listed, (list, dict)):
        return problems
    if isinstance(listed, list):
        for index, item in enumerate(listed):
            if isinstance(item, dict) and "file" in item:
                problems += [f"documents/{index}: {where(e)}: {e.message[:200]}" for e in FILE_V.iter_errors(item)]
    documents = gather(entry_path, entry, problems)
    keys, records = Counter(), {}
    for place, doc, is_file in documents:
        validator = DOCUMENT_V if is_file else EMBEDDED_V
        problems += [f"{place}: {where(e)}: {e.message[:200]}" for e in validator.iter_errors(doc)]
        if is_file and "area" not in doc:
            problems.append(f"{place}: (document): area is required")
        if not isinstance(doc.get("area"), str):
            continue
        key = (doc["area"], doc.get("id", doc.get("kind")))
        keys[key] += 1
        ids = set()
        for collection in RECORDS:
            ids |= {r.get("id") for r in doc.get(collection, []) if isinstance(r, dict)}
        records[key] = ids
        for collection in UNIQUE:
            counts = Counter(r.get("id") for r in doc.get(collection, []) if isinstance(r, dict))
            problems += [f"{place}: {collection}: duplicate id {i!r}" for i, n in counts.items() if n > 1]
        for entity in doc.get("entities", []):
            if isinstance(entity, dict):
                for collection in ("flow", "stages"):
                    counts = Counter(s.get("id") for s in entity.get(collection, []) if isinstance(s, dict))
                    problems += [f"{place}: {entity.get('id')}/{collection}: duplicate id {i!r}" for i, n in counts.items() if n > 1]
        problems += edges(place, doc)
    problems += [f"documents: {key[0]}#{key[1]} appears {n} times" for key, n in keys.items() if n > 1]
    for place, doc, _ in documents:
        for here, _form, value in references(doc, place):
            area, _, rest = value.partition("#")
            document, _, record = rest.partition("/")
            if (area, document) not in records:
                problems.append(f"{here}: unresolved reference {value}")
            elif record and record not in records[(area, document)]:
                problems.append(f"{here}: {area}#{document} has no record {record}")
    return problems


def edges(place, doc):
    out = []
    ids = {c["id"] for c in doc.get("components", doc.get("types", doc.get("states", doc.get("nodes", [])))) if isinstance(c, dict) and "id" in c}
    for edge in doc.get("relationships", doc.get("transitions", [])):
        if isinstance(edge, dict) and "from" in edge:
            out += [f"{place}: {side} {edge[side]!r} names nothing in this document" for side in ("from", "to") if edge.get(side) not in ids]
    if doc.get("kind") == "state" and doc.get("initialState") not in ids:
        out.append(f"{place}: initialState {doc.get('initialState')!r} is not a state")
    if doc.get("kind") == "deployment":
        out += [f"{place}: artifact {a.get('id')!r} is deployedTo {a.get('deployedTo')!r}, which is not a node" for a in doc.get("artifacts", []) if a.get("deployedTo") not in ids]
    for entity in doc.get("entities", []):
        if isinstance(entity, dict) and "alternatives" in entity:
            steps = {s.get("id") for s in entity.get("flow", [])}
            out += [f"{place}: {entity.get('id')}: alternative at step {a.get('atStep')!r}, which is not a step" for a in entity["alternatives"] if a.get("atStep") not in steps]
    return out


if __name__ == "__main__":
    found = check(sys.argv[1]) if len(sys.argv) > 1 else sys.exit(__doc__)
    if "--json" in sys.argv:
        print(json.dumps(found, indent=2))
    else:
        print("\n".join(found) or "valid")
    sys.exit(1 if found else 0)
