#!/usr/bin/env python3
"""Validate DTI pipeline packets against the schemas in `schemas/`.

Why this exists
---------------
The four schemas shipped for years without ever being loaded by anything except
a test that did `JSON.parse` on them. Meanwhile three of them had drifted away
from what the pipeline actually writes, so they described a packet nobody
produced. A contract nothing checks is worse than no contract: it reads as
verified and is not.

Why stdlib only
---------------
`jsonschema` is not a dependency and the pipeline must run offline inside a task
workspace. The four schemas use a small keyword set, so a hand-rolled validator
covers them exactly — and anything outside that set fails LOUDLY at load time
rather than being silently ignored. Silent ignorance would hand back a green
light that means nothing.

Exit codes
----------
0  every packet conforms
1  a packet does not conform (the data is wrong)
2  a schema uses a keyword this validator does not implement (the check is wrong)
"""
import argparse
import json
import os
import re
import sys

# Keywords these schemas are allowed to use. Anything here is implemented below.
KEYWORDS = frozenset({
    "type", "required", "properties", "additionalProperties", "items",
    "enum", "minItems", "maxItems", "minLength", "maxLength", "pattern",
    "title", "description", "$schema", "$id", "$comment",
})

# Recognised JSON Schema keywords we deliberately do not implement. Seeing one
# means the schema outgrew this validator; that must stop the run, not pass it.
UNSUPPORTED = frozenset({
    "$ref", "$defs", "definitions", "oneOf", "anyOf", "allOf", "not",
    "if", "then", "else", "const", "format", "multipleOf",
    "exclusiveMinimum", "exclusiveMaximum", "uniqueItems", "contains",
    "patternProperties", "propertyNames", "dependentRequired",
    "dependentSchemas", "prefixItems", "unevaluatedProperties",
    "unevaluatedItems", "minProperties", "maxProperties",
})

SCHEMA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "schemas")

TYPES = {
    "object": lambda v: isinstance(v, dict),
    "array": lambda v: isinstance(v, list),
    "string": lambda v: isinstance(v, str),
    # bool is a subclass of int in Python; a boolean is not an integer here.
    "integer": lambda v: isinstance(v, int) and not isinstance(v, bool),
    "number": lambda v: isinstance(v, (int, float)) and not isinstance(v, bool),
    "boolean": lambda v: isinstance(v, bool),
    "null": lambda v: v is None,
}


class SchemaUnsupported(Exception):
    """A schema uses a keyword outside the implemented subset.

    Raised while loading the schema, so an unknown construct can never be
    silently skipped and reported as a pass.
    """


def check_schema_supported(schema, path="$"):
    """Walk one schema; raise SchemaUnsupported on anything unimplemented."""
    if isinstance(schema, list):
        for index, item in enumerate(schema):
            check_schema_supported(item, "%s[%d]" % (path, index))
        return
    if not isinstance(schema, dict):
        return
    for key, value in schema.items():
        if key in UNSUPPORTED:
            raise SchemaUnsupported("%s.%s is not supported by validate_packets.py" % (path, key))
        if key not in KEYWORDS:
            raise SchemaUnsupported("%s.%s is not a recognised schema keyword" % (path, key))
        if key == "properties" and isinstance(value, dict):
            for name, sub in value.items():
                check_schema_supported(sub, "%s.properties.%s" % (path, name))
        elif key == "items":
            check_schema_supported(value, path + ".items")
    # A schema with an unknown `type` would silently accept everything.
    declared = schema.get("type")
    if declared is not None:
        names = declared if isinstance(declared, list) else [declared]
        for name in names:
            if name not in TYPES:
                raise SchemaUnsupported("%s.type '%s' is not a known type" % (path, name))


def schema_path(name):
    return os.path.join(SCHEMA_DIR, name + ".schema.json")


def load_schema(name):
    with open(schema_path(name), encoding="utf-8") as handle:
        schema = json.load(handle)
    check_schema_supported(schema, name)
    return schema


def type_matches(value, expected):
    for name in (expected if isinstance(expected, list) else [expected]):
        predicate = TYPES.get(name)
        if predicate is not None and predicate(value):
            return True
    return False


def _describe(value):
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, dict):
        return "object"
    if isinstance(value, list):
        return "array"
    if isinstance(value, str):
        return "string"
    if isinstance(value, int):
        return "integer"
    if isinstance(value, float):
        return "number"
    if value is None:
        return "null"
    return type(value).__name__


def validate(instance, schema, path="$"):
    """Return a list of human-readable problems; empty means it conforms."""
    errors = []
    declared = schema.get("type")
    if declared is not None and not type_matches(instance, declared):
        names = declared if isinstance(declared, list) else [declared]
        errors.append("%s: expected %s, found %s" % (path, "/".join(names), _describe(instance)))
        return errors  # further keywords would only add noise

    if "enum" in schema and instance not in schema["enum"]:
        errors.append("%s: %r is not one of %r" % (path, instance, schema["enum"]))

    if isinstance(instance, dict):
        for name in schema.get("required", []):
            if name not in instance:
                errors.append("%s: missing required key '%s'" % (path, name))
        properties = schema.get("properties", {})
        for key, value in instance.items():
            if key in properties:
                errors.extend(validate(value, properties[key], "%s.%s" % (path, key)))
            elif schema.get("additionalProperties") is False:
                errors.append("%s: unexpected key '%s'" % (path, key))

    if isinstance(instance, list):
        if "minItems" in schema and len(instance) < schema["minItems"]:
            errors.append("%s: expected at least %d items, found %d" % (path, schema["minItems"], len(instance)))
        if "maxItems" in schema and len(instance) > schema["maxItems"]:
            errors.append("%s: expected at most %d items, found %d" % (path, schema["maxItems"], len(instance)))
        item_schema = schema.get("items")
        if isinstance(item_schema, dict):
            for index, value in enumerate(instance):
                errors.extend(validate(value, item_schema, "%s[%d]" % (path, index)))

    if isinstance(instance, str):
        if "minLength" in schema and len(instance) < schema["minLength"]:
            errors.append("%s: shorter than minLength %d" % (path, schema["minLength"]))
        if "maxLength" in schema and len(instance) > schema["maxLength"]:
            errors.append("%s: longer than maxLength %d" % (path, schema["maxLength"]))
        if "pattern" in schema and not re.search(schema["pattern"], instance):
            errors.append("%s: does not match pattern %s" % (path, schema["pattern"]))

    return errors


def validate_file(data_path, schema_name):
    schema = load_schema(schema_name)
    with open(data_path, encoding="utf-8") as handle:
        data = json.load(handle)
    return validate(data, schema)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Validate DTI pipeline packets against pipeline/schemas/.")
    parser.add_argument("--packet", action="append", default=[], metavar="NAME=PATH",
                        help="packet to check; NAME is a file in schemas/ (repeatable)")
    parser.add_argument("--json", action="store_true", help="machine-readable result on stdout")
    args = parser.parse_args(argv)

    if not args.packet:
        parser.error("at least one --packet NAME=PATH is required")

    errors = []
    unsupported = []
    for spec in args.packet:
        if "=" not in spec:
            parser.error("--packet wants NAME=PATH, got %r" % spec)
        name, data_path = spec.split("=", 1)
        try:
            problems = validate_file(data_path, name)
        except SchemaUnsupported as error:
            unsupported.append({"packet": name, "message": str(error)})
            continue
        except (OSError, ValueError) as error:
            errors.append({"packet": name, "path": "$", "message": str(error)})
            continue
        for message in problems:
            errors.append({"packet": name, "path": message.split(":", 1)[0], "message": message})

    if args.json:
        print(json.dumps({"ok": not errors and not unsupported, "unsupported": unsupported, "errors": errors}, ensure_ascii=False))
    else:
        for item in unsupported:
            print("SCHEMA_UNSUPPORTED %s: %s" % (item["packet"], item["message"]))
        for item in errors:
            print("SCHEMA_ERROR %s: %s" % (item["packet"], item["message"]))
        if not errors and not unsupported:
            print("SCHEMA_OK %d packet(s)" % len(args.packet))

    if unsupported:
        return 2
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
