"""Prepare verified upstream inputs in the temporary Bifrost checkout."""
import os
from pathlib import Path

v = os.environ["SHEN_KERNEL"]
src = Path(os.environ["BIFROST_KERNEL"])
sha = os.environ["BIFROST_SHA256"]
if (src / "VERSION").read_text().strip() != v:
    raise SystemExit("kernel version mismatch")

def edit(name, old, new):
    path = Path(name)
    text = path.read_text()
    if text.count(old) != 1:
        raise SystemExit(f"review changed anchor in {name}: {old}")
    path.write_text(text.replace(old, new))

import re
commit = os.environ["SHEN_RELEASE_COMMIT"]
if not re.fullmatch("[a-f0-9]{40}", commit):
    raise SystemExit("expected full upstream release commit")

tests, extensions = map(int, os.environ["SHEN_SUITE_COUNTS"].split())
if min(tests, extensions) <= 0:
    raise SystemExit("review kernel and extension counts")

import shutil
import hashlib
regressions = int(os.environ["SHEN_REGRESSION_COUNT"])
if regressions <= 0:
    raise SystemExit("review regression count")
anchor = "const kernels = {"
edit("scripts/config.js", anchor, anchor + f"\n  '{v}': {{ commit: '{commit}', sha256: '{sha}', tests: {tests}, regressions: {regressions} }},")
dest = Path("kernel") / v
shutil.copytree(src, dest)
for folder, files in [(dest / "klambda", "*.kl"), (dest, "**/*")]:
    inventory = []
    for path in sorted(folder.glob(files), key=lambda p: p.as_posix()):
        if path.is_file():
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            inventory.append(f"{digest}  {path.relative_to(folder).as_posix()}\n")
    (folder / "SHA256SUMS").write_text("".join(inventory))
