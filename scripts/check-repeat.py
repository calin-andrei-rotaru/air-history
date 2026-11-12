"""Offline replay of a fully overlapping batch; compare actual Spark outputs."""
import hashlib
import json
from pathlib import Path
import shutil
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.run import run

raw = Path("data/raw")
baseline_snapshot = json.loads(Path("web/public/data/snapshot.json").read_text(encoding="utf-8"))
baseline_profile = json.loads(Path("data/processed/profile.json").read_text(encoding="utf-8"))
source = next(p for p in sorted(raw.iterdir()) if (p / "manifest.json").exists())
target = raw / (source.name + "-overlap-replay")
target.mkdir(exist_ok=True)
for path in source.iterdir():
    if path.is_file():
        shutil.copy2(path, target / path.name)
manifest = json.loads((target / "manifest.json").read_text(encoding="utf-8"))
manifest["batchId"] = target.name
manifest["replayOf"] = source.name
(target / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
snapshot, profile = run(raw, Path("data/processed"), "2026-10-12", "2026-11-11", Path("web/public/data/snapshot.json"))
def digest(series):
    return hashlib.sha256(json.dumps(series, sort_keys=True, ensure_ascii=True).encode()).hexdigest()
evidence = {"mode": "offline exact overlap replay (no second source retrieval)", "originalBatch": source.name, "replayBatch": target.name, "rawRowsBefore": baseline_profile["rawRows"], "rawRowsAfter": profile["rawRows"], "silverKeysBefore": baseline_profile["silverKeyCount"], "silverKeysAfter": profile["silverKeyCount"], "goldSha256Before": digest(baseline_snapshot["series"]), "goldSha256After": digest(snapshot["series"])}
assert evidence["silverKeysBefore"] == evidence["silverKeysAfter"]
assert evidence["goldSha256Before"] == evidence["goldSha256After"]
evidence["passed"] = True
Path("docs/evidence").mkdir(exist_ok=True)
Path("docs/evidence/repeat-backfill.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
print(json.dumps(evidence, indent=2))
