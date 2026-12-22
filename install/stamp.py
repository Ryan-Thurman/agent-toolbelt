#!/usr/bin/env python3
"""Write or merge the install stamp (.agents/.toolbelt-stamp.json and the private variant).

Called by install/lib.sh. Reads relative file keys from stdin, one per line. A key
of the form "<file>#agent-toolbelt" hashes only the lines between the marker lines
in <file>. A key that is a symlink goes to "links" with its link target. Merges with an existing stamp so incremental installs keep a full record.
"""
import argparse
import datetime
import hashlib
import json
import os
import sys
from pathlib import Path

BEGIN = "<!-- BEGIN agent-toolbelt -->"
END = "<!-- END agent-toolbelt -->"


def sha(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def hash_key(target: Path, key: str):
    name, _, frag = key.partition("#")
    path = target / name
    if not path.is_file():
        return None
    data = path.read_bytes()
    if not frag:
        return sha(data)
    lines = data.decode("utf-8", "replace").splitlines(keepends=True)
    inside, out = False, []
    for line in lines:
        text = line.rstrip("\r\n")
        if text == BEGIN:
            inside, out = True, []
        elif text == END and inside:
            return sha("".join(out).encode())
        elif inside:
            out.append(line)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", required=True)
    ap.add_argument("--stamp", required=True)
    ap.add_argument("--origin", required=True, choices=["public", "private"])
    ap.add_argument("--version", required=True)
    ap.add_argument("--tag", default="")
    ap.add_argument("--commit", default="")
    ap.add_argument("--dirty", default="")
    ap.add_argument("--harnesses", default="")
    ap.add_argument("--packs", default="")
    a = ap.parse_args()

    target, stamp = Path(a.target), Path(a.stamp)
    old = {}
    if stamp.is_file():
        try:
            old = json.loads(stamp.read_text())
            if not isinstance(old, dict) or old.get("schema") != 1:
                raise ValueError("unsupported schema")
        except ValueError as exc:
            print(f"  warning: replacing unreadable stamp {stamp}: {exc}", file=sys.stderr)
            old = {}

    files = dict(old.get("files", {}))
    links = dict(old.get("links", {}))
    for key in (k.strip() for k in sys.stdin.read().splitlines()):
        if key and (target / key).is_symlink():
            links[key] = os.readlink(target / key)
        elif key and (digest := hash_key(target, key)):
            files[key] = digest

    doc = {
        "schema": 1,
        "toolbelt": {
            "version": a.version,
            "tag": a.tag or None,
            "commit": a.commit or None,
            "dirty": None if a.dirty == "" else a.dirty == "true",
            "origin": a.origin,
        },
        "harnesses": sorted(set(old.get("harnesses", [])) | set(a.harnesses.split())),
        "packs": sorted(set(old.get("packs", [])) | set(a.packs.split())),
        "installed_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "files": dict(sorted(files.items())),
    }
    if links:
        doc["links"] = dict(sorted(links.items()))
    stamp.parent.mkdir(parents=True, exist_ok=True)
    stamp.write_text(json.dumps(doc, indent=2, sort_keys=True) + "\n")


main()
