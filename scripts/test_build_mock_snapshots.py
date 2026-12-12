"""Pengujian untuk validator snapshot read-only scripts/build_mock_snapshots.py."""

import json
import shutil
from pathlib import Path

from scripts.build_mock_snapshots import (
    REQUIRED_SNAPSHOT_FILES,
    main as validator_main,
    validate_all_snapshots,
)

REPO_SNAPSHOTS_DIR = Path(__file__).resolve().parents[1] / "backend" / "snapshots"


def test_real_snapshots_pass_without_mutation() -> None:
    before_mtimes = {
        name: (REPO_SNAPSHOTS_DIR / name).stat().st_mtime_ns
        for name in REQUIRED_SNAPSHOT_FILES
    }
    summary = validate_all_snapshots()
    after_mtimes = {
        name: (REPO_SNAPSHOTS_DIR / name).stat().st_mtime_ns
        for name in REQUIRED_SNAPSHOT_FILES
    }
    assert before_mtimes == after_mtimes
    assert summary["total"] == 7
    assert summary["passed"] == 7
    assert summary["failed"] == 0
    assert summary["missing"] == 0
    assert summary["all_valid"] is True
    assert validator_main([]) == 0


def test_missing_snapshot_returns_nonzero_exit(tmp_path: Path) -> None:
    for name in REQUIRED_SNAPSHOT_FILES[:-1]:
        shutil.copy(REPO_SNAPSHOTS_DIR / name, tmp_path / name)

    summary = validate_all_snapshots(snapshots_dir=tmp_path)
    assert summary["all_valid"] is False
    assert summary["missing"] == 1
    assert validator_main(["--snapshots-dir", str(tmp_path)]) == 1


def test_invalid_json_bad_coordinates_and_secret_leak_detected(tmp_path: Path) -> None:
    for name in REQUIRED_SNAPSHOT_FILES:
        shutil.copy(REPO_SNAPSHOTS_DIR / name, tmp_path / name)

    # Rusak JSON syntax di satu file
    (tmp_path / "fact_check_sample.json").write_text("{broken json", encoding="utf-8")

    # Koordinat di luar batas + secret token leak di file lain
    loc_data = json.loads((tmp_path / "location_risk_sample.json").read_text(encoding="utf-8"))
    loc_data["coordinates"]["lat"] = 190.0
    loc_data["official_hazard"]["volcano_krb"]["remark"] = "Bearer abcdef1234567890abcdef"
    (tmp_path / "location_risk_sample.json").write_text(json.dumps(loc_data), encoding="utf-8")

    summary = validate_all_snapshots(snapshots_dir=tmp_path)
    assert summary["all_valid"] is False
    assert summary["failed"] == 2
    assert validator_main(["--snapshots-dir", str(tmp_path)]) == 1
