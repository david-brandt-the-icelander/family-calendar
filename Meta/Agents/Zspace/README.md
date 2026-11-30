# Zspace

What a repository needs in order to check its zspace: the JSON Schema of the [zspace metadata standard](https://zazzcat.com/pearls/zspace-metadata-standard.md), version 1, draft 6, and its reference checker. They are copies; the standard is the source, so change them there and copy them here.

| File | What |
| --- | --- |
| `zspace.schema.json` | The schema of the entry document and everything in it |
| `document.schema.json` | The schema of one document kept in a file of its own |
| `check.py` | Checks the shape (against the schemas) and the integrity (ids, references) of a zspace |

```bash
python3 Agents/Zspace/check.py .zazzcat-com/zspace.json
```

It needs the Python `jsonschema` package. In a repository that has copied this folder to `Meta/Agents/Zspace/` the command is `python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json`. A valid zspace is well-formed, not true: whether it is true is checked by reading what it cites.

`../Examples/` is a fictional zspace, one document of every kind the skills write, that passes the check.
