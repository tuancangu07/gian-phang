from pydantic import BaseModel, Field
from typing import Literal, Optional


class Point(BaseModel):
    id: str
    name: str
    x: float
    y: float


class Member(BaseModel):
    id: str
    name: str
    start_point: str
    end_point: str
    material: str


class Material(BaseModel):
    id: str
    name: str
    A: float = 0.001
    E: float = 200.0
    density: float = 7850.0


class Load(BaseModel):
    id: str
    name: str
    point: str
    Fx: float = 0.0
    Fy: float = 0.0


SupportKind = Literal["pin", "roller_y", "roller_x"]


class Support(BaseModel):
    id: str
    name: str
    point: str
    type: SupportKind


class Truss(BaseModel):
    points: list[Point] = Field(default_factory=list)
    members: list[Member] = Field(default_factory=list)
    materials: list[Material] = Field(default_factory=list)
    loads: list[Load] = Field(default_factory=list)
    supports: list[Support] = Field(default_factory=list)


class CreateTrussRequest(BaseModel):
    template: Optional[str] = None
    truss: Optional[Truss] = None


class CreateTrussResponse(BaseModel):
    id: str
    truss: Truss