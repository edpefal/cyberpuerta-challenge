#!/usr/bin/env python3
"""Copy harness into an existing app. Never overwrite a differing file."""
from pathlib import Path
import argparse, shutil, sys

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("app", type=Path)
args = p.parse_args()
source = Path(__file__).resolve().parent.parent
target = args.app.resolve()
if target == source or source in target.parents or not (target / "package.json").is_file():
    sys.exit("Use an existing, separate Expo app directory containing package.json.")
conflicts = []
for name in ("AGENTS.md", "CLAUDE.md", "README.md", ".gitignore", ".claude", ".codex", "config", "docs", "prompts", "scripts", "templates"):
    entry = source / name
    files = sorted(entry.rglob("*")) if entry.is_dir() else [entry]
    for f in files:
        if not f.is_file() or "__pycache__" in f.parts:
            continue
        rel = f.relative_to(source)
        if str(rel) == "README.md":
            rel = Path("README.harness.md")
        dest = target / rel
        # Reject any symlink in the destination path.
        if any(x.is_symlink() for x in (dest, *dest.parents) if x != target and target in x.parents):
            conflicts.append(str(rel) + " (symlink)")
            continue
        if dest.exists():
            if not dest.is_file() or dest.read_bytes() != f.read_bytes():
                conflicts.append(str(rel))
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
        print("COPIED", rel)
if conflicts:
    print("\nRETAINED existing files. Compare and merge manually before continuing:")
    for c in conflicts:
        print(" -", c)
    print("Source:", source)
    sys.exit(2)
print("Harness attached. Read README.harness.md and review permissions.")
