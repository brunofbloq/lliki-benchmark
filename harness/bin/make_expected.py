#!/usr/bin/env python3
"""Compute expected search counts for the frozen wiki dataset (harness-only).

Counting rule (frozen, applies to every implementation):
  * Included files: every *.md under the wiki dir, except paths under
    `private/`, paths under `drafts/`, and names ending in `.draft.md`.
  * Visible text only: image alt text, link URLs, raw HTML tags and the
    contents of <script> elements are removed. Headings, paragraphs, lists,
    table cells and code blocks are kept.
  * Matching: case-insensitive substring count (Python str.lower()), per query,
    summed over all included files.

Usage: make_expected.py <wiki_dir> <out_json>
Run with -I so no local module can shadow the standard library.
"""
import json
import pathlib
import re
import sys

EXCLUDED_DIRS = {"private", "drafts"}


def included(path: pathlib.Path, root: pathlib.Path) -> bool:
    rel = path.relative_to(root)
    if path.suffix != ".md":
        return False
    if rel.parts and rel.parts[0] in EXCLUDED_DIRS:
        return False
    return not path.name.endswith(".draft.md")


def visible_text(md: str) -> str:
    md = re.sub(r"<script\b[^>]*>.*?</script>", " ", md, flags=re.S | re.I)
    md = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", md)          # image: drop alt and src
    md = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", md)       # link: keep text only
    md = re.sub(r"<[^>]+>", " ", md)                       # raw HTML tags
    return md


def main(wiki: str, out: str) -> None:
    root = pathlib.Path(wiki)
    queries = ["ledger", "LEDGER", "retention", "statement", "reconcile", "café", "zzz-no-match"]
    files = sorted(p for p in root.rglob("*.md") if included(p, root))
    texts = {str(p.relative_to(root)): visible_text(p.read_text(encoding="utf-8")) for p in files}
    counts = {}
    for q in queries:
        needle = q.lower()
        per_file = {name: text.lower().count(needle) for name, text in texts.items()}
        counts[q] = {"total": sum(per_file.values()), "files": {k: v for k, v in per_file.items() if v}}
    result = {"rule": "see make_expected.py header", "included_files": sorted(texts), "queries": counts}
    pathlib.Path(out).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for q in queries:
        print(f"{q!r}: {counts[q]['total']}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
