from __future__ import annotations

from pathlib import Path
from typing import Dict, List
from pydantic import ValidationError

from myverse.loader import collect_spec_files, load_spec_file
from myverse.models import (
    Character,
    ChronicleEvent,
    Era,
    Item,
    Location,
    ResourceManifest,
    Scene,
    time_sort_key,
)


MODEL_BY_TYPE = {
    "character": Character,
    "item": Item,
    "location": Location,
    "scene": Scene,
    "resource_manifest": ResourceManifest,
    "era": Era,
    "chronicle_event": ChronicleEvent,
}


class ValidationResult:
    def __init__(self) -> None:
        self.errors: List[str] = []
        self.warnings: List[str] = []
        self.objects: Dict[str, object] = {}

    @property
    def ok(self) -> bool:
        return not self.errors


def validate_spec(spec_root: Path) -> ValidationResult:
    result = ValidationResult()
    files = collect_spec_files(spec_root)

    for file_path in files:
        try:
            raw = load_spec_file(file_path)
        except Exception as exc:
            result.errors.append(f"{file_path}: failed to load file: {exc}")
            continue

        obj_type = raw.get("type")
        if obj_type not in MODEL_BY_TYPE:
            result.errors.append(
                f"{file_path}: unknown type '{obj_type}', expected one of {sorted(MODEL_BY_TYPE)}"
            )
            continue

        model_cls = MODEL_BY_TYPE[obj_type]
        try:
            model = model_cls.model_validate(raw)
        except ValidationError as exc:
            result.errors.append(f"{file_path}: schema validation failed\n{exc}")
            continue

        if model.id in result.objects:
            result.errors.append(f"{file_path}: duplicate id '{model.id}'")
            continue

        result.objects[model.id] = model

    _validate_references(result)
    return result


def _validate_references(result: ValidationResult) -> None:
    all_ids = set(result.objects.keys())

    for obj_id, obj in result.objects.items():
        if isinstance(obj, Location):
            for ref in obj.connections:
                if ref not in all_ids:
                    result.errors.append(
                        f"location '{obj_id}' references missing connection '{ref}'"
                    )

        elif isinstance(obj, Scene):
            if obj.location_ref not in all_ids:
                result.errors.append(
                    f"scene '{obj_id}' references missing location '{obj.location_ref}'"
                )
            else:
                target = result.objects[obj.location_ref]
                if not isinstance(target, Location):
                    result.errors.append(
                        f"scene '{obj_id}' location_ref '{obj.location_ref}' is not a location"
                    )

            for p in obj.participants:
                if p.character_ref not in all_ids:
                    result.errors.append(
                        f"scene '{obj_id}' references missing character '{p.character_ref}'"
                    )
                else:
                    target = result.objects[p.character_ref]
                    if not isinstance(target, Character):
                        result.errors.append(
                            f"scene '{obj_id}' participant '{p.character_ref}' is not a character"
                        )

        elif isinstance(obj, ChronicleEvent):
            if obj.era_ref:
                if obj.era_ref not in all_ids:
                    result.errors.append(
                        f"chronicle_event '{obj_id}' references missing era '{obj.era_ref}'"
                    )
                else:
                    target = result.objects[obj.era_ref]
                    if not isinstance(target, Era):
                        result.errors.append(
                            f"chronicle_event '{obj_id}' era_ref '{obj.era_ref}' is not an era"
                        )

            for ref in obj.character_refs:
                if ref not in all_ids:
                    result.errors.append(
                        f"chronicle_event '{obj_id}' references missing character '{ref}'"
                    )
                    continue

                target = result.objects[ref]
                if not isinstance(target, Character):
                    result.errors.append(
                        f"chronicle_event '{obj_id}' character_ref '{ref}' is not a character"
                    )
                    continue

                event_key = time_sort_key(obj.time)
                birth_key = time_sort_key(target.life.birth)
                if event_key < birth_key:
                    result.warnings.append(
                        f"chronicle_event '{obj_id}' happens before character '{ref}' birth"
                    )

                if target.life.death is not None:
                    death_key = time_sort_key(target.life.death)
                    if event_key > death_key:
                        result.warnings.append(
                            f"chronicle_event '{obj_id}' happens after character '{ref}' death"
                        )

            for ref in obj.item_refs:
                if ref not in all_ids:
                    result.errors.append(
                        f"chronicle_event '{obj_id}' references missing item '{ref}'"
                    )
                else:
                    target = result.objects[ref]
                    if not isinstance(target, Item):
                        result.errors.append(
                            f"chronicle_event '{obj_id}' item_ref '{ref}' is not an item"
                        )

            for ref in obj.location_refs:
                if ref not in all_ids:
                    result.errors.append(
                        f"chronicle_event '{obj_id}' references missing location '{ref}'"
                    )
                else:
                    target = result.objects[ref]
                    if not isinstance(target, Location):
                        result.errors.append(
                            f"chronicle_event '{obj_id}' location_ref '{ref}' is not a location"
                        )

            for ref in obj.related_event_refs:
                if ref not in all_ids:
                    result.errors.append(
                        f"chronicle_event '{obj_id}' references missing related event '{ref}'"
                    )
                else:
                    target = result.objects[ref]
                    if not isinstance(target, ChronicleEvent):
                        result.errors.append(
                            f"chronicle_event '{obj_id}' related_event_ref '{ref}' is not a chronicle_event"
                        )
