from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List
import json
import shutil

from myverse.models import Character, ChronicleEvent
from myverse.validator import validate_spec


def build_ir(spec_root: Path) -> Dict[str, Any]:
    validation = validate_spec(spec_root)
    if not validation.ok:
        raise ValueError("Cannot build IR: validation failed")

    grouped: Dict[str, Dict[str, Any]] = {
        "characters": {},
        "items": {},
        "locations": {},
        "scenes": {},
        "resource_manifests": {},
        "eras": {},
        "chronicle_events": {},
    }

    chronicle_index: Dict[str, Dict[str, List[str]]] = {
        "by_character": {},
        "by_item": {},
        "by_location": {},
        "by_era": {},
    }

    life_index: Dict[str, Dict[str, Any]] = {}
    timeline_entries: List[Dict[str, Any]] = []

    for obj_id, obj in validation.objects.items():
        payload = obj.model_dump(mode="json")

        match payload["type"]:
            case "character":
                grouped["characters"][obj_id] = payload
            case "item":
                grouped["items"][obj_id] = payload
            case "location":
                grouped["locations"][obj_id] = payload
            case "scene":
                grouped["scenes"][obj_id] = payload
            case "resource_manifest":
                grouped["resource_manifests"][obj_id] = payload
            case "era":
                grouped["eras"][obj_id] = payload
            case "chronicle_event":
                grouped["chronicle_events"][obj_id] = payload
            case other:
                raise ValueError(f"Unexpected type in IR build: {other}")

        if isinstance(obj, Character):
            life_index[obj.id] = {
                "birth": payload["life"]["birth"],
                "death": payload["life"]["death"],
            }

            timeline_entries.append(
                {
                    "kind": "birth",
                    "subject_ref": obj.id,
                    "subject_type": "character",
                    "time": payload["life"]["birth"],
                }
            )

            if payload["life"]["death"] is not None:
                timeline_entries.append(
                    {
                        "kind": "death",
                        "subject_ref": obj.id,
                        "subject_type": "character",
                        "time": payload["life"]["death"],
                    }
                )

        if isinstance(obj, ChronicleEvent):
            for ref in obj.character_refs:
                chronicle_index["by_character"].setdefault(ref, []).append(obj.id)
            for ref in obj.item_refs:
                chronicle_index["by_item"].setdefault(ref, []).append(obj.id)
            for ref in obj.location_refs:
                chronicle_index["by_location"].setdefault(ref, []).append(obj.id)
            if obj.era_ref:
                chronicle_index["by_era"].setdefault(obj.era_ref, []).append(obj.id)

            timeline_entries.append(
                {
                    "kind": "event",
                    "event_ref": obj.id,
                    "time": payload["time"],
                    "importance": payload["importance"],
                }
            )

    return {
        "format": "myverse_ir",
        "version": "0.1",
        "objects": grouped,
        "chronicle_index": chronicle_index,
        "life_index": life_index,
        "timeline_entries": timeline_entries,
    }


def write_ir(spec_root: Path, output_path: Path) -> None:
    ir = build_ir(spec_root)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as f:
        json.dump(ir, f, ensure_ascii=False, indent=2)
        f.write("\n")


def copy_assets_for_build(project_root: Path, output_path: Path) -> Path | None:
    source_assets = project_root / "assets"
    if not source_assets.exists():
        return None

    build_root = output_path.parent.parent
    target_assets = build_root / "assets"

    if target_assets.exists():
        shutil.rmtree(target_assets)

    shutil.copytree(
        source_assets,
        target_assets,
        ignore=shutil.ignore_patterns(".DS_Store"),
    )

    return target_assets


def write_build(spec_root: Path, output_path: Path) -> Path | None:
    write_ir(spec_root, output_path)
    project_root = spec_root.resolve().parent
    return copy_assets_for_build(project_root, output_path)
