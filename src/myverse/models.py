from __future__ import annotations

from typing import Dict, List, Literal, Optional, Union
from pydantic import BaseModel, ConfigDict, Field, model_validator


ScalarValue = Union[str, int, float, bool]


def time_sort_key(tp: "TimePoint") -> tuple[int, int, int]:
    year = tp.year if tp.year is not None else -10**9
    month = tp.month if tp.month is not None else 0
    day = tp.day if tp.day is not None else 0
    return (year, month, day)


class TextBlock(BaseModel):
    model_config = ConfigDict(extra="forbid")

    long: Optional[str] = None
    flavor: Optional[str] = None


class MyVerseBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    type: str
    display_name: str
    tags: List[str] = Field(default_factory=list)
    text: Optional[TextBlock] = None


class TimePoint(BaseModel):
    model_config = ConfigDict(extra="forbid")

    calendar: str = "default"
    year: Optional[int] = None
    month: Optional[int] = None
    day: Optional[int] = None
    precision: Literal["year", "month", "day"] = "year"

    @model_validator(mode="after")
    def validate_precision(self) -> "TimePoint":
        if self.precision == "day":
            if self.year is None or self.month is None or self.day is None:
                raise ValueError("precision='day' requires year, month, and day")
        elif self.precision == "month":
            if self.year is None or self.month is None:
                raise ValueError("precision='month' requires year and month")
            if self.day is not None:
                raise ValueError("precision='month' should not include day")
        elif self.precision == "year":
            if self.year is None:
                raise ValueError("precision='year' requires year")
            if self.month is not None or self.day is not None:
                raise ValueError("precision='year' should not include month/day")
        return self


class TimeRange(BaseModel):
    model_config = ConfigDict(extra="forbid")

    calendar: str = "default"
    start_year: Optional[int] = None
    end_year: Optional[int] = None

    @model_validator(mode="after")
    def validate_range(self) -> "TimeRange":
        if self.start_year is not None and self.end_year is not None:
            if self.start_year > self.end_year:
                raise ValueError("start_year must be <= end_year")
        return self


class LifeSpan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    birth: TimePoint
    death: Optional[TimePoint] = None

    @model_validator(mode="after")
    def validate_order(self) -> "LifeSpan":
        if self.death is not None:
            if time_sort_key(self.birth) > time_sort_key(self.death):
                raise ValueError("death must not be earlier than birth")
        return self


class CharacterVisual(BaseModel):
    model_config = ConfigDict(extra="forbid")

    portrait_model: Optional[str] = None
    battle_model: Optional[str] = None


class CharacterAttributes(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hp: int = 100
    mp: int = 0
    atk: int = 10
    defense: int = 10
    agility: int = 10


class Character(MyVerseBase):
    type: Literal["character"]
    life: LifeSpan
    visual: CharacterVisual = Field(default_factory=CharacterVisual)
    attributes: CharacterAttributes = Field(default_factory=CharacterAttributes)


class Item(MyVerseBase):
    type: Literal["item"]
    category: str
    properties: Dict[str, ScalarValue] = Field(default_factory=dict)


class Location(MyVerseBase):
    type: Literal["location"]
    kind: Literal["world", "region", "scene", "room"]
    connections: List[str] = Field(default_factory=list)
    geometry_ref: Optional[str] = None


class SceneParticipant(BaseModel):
    model_config = ConfigDict(extra="forbid")

    character_ref: str
    role: Optional[str] = None


class Scene(MyVerseBase):
    type: Literal["scene"]
    location_ref: str
    participants: List[SceneParticipant] = Field(default_factory=list)


class ResourceManifest(MyVerseBase):
    type: Literal["resource_manifest"]
    mappings: Dict[str, str] = Field(default_factory=dict)


class Era(MyVerseBase):
    type: Literal["era"]
    time_range: TimeRange


class ChronicleEvent(MyVerseBase):
    type: Literal["chronicle_event"]

    time: TimePoint
    importance: Literal["minor", "major", "critical"] = "major"

    era_ref: Optional[str] = None
    timeline_ref: Optional[str] = None

    character_refs: List[str] = Field(default_factory=list)
    item_refs: List[str] = Field(default_factory=list)
    location_refs: List[str] = Field(default_factory=list)
    related_event_refs: List[str] = Field(default_factory=list)

    consequences: List[str] = Field(default_factory=list)
