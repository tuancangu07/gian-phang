BLANK_TEMPLATE_KEY = "__blank__"


def _pratt_truss() -> dict:
    return {
        "points": [
            {"id": "P1", "name": "P1", "x": 0.0, "y": 0.0},
            {"id": "P2", "name": "P2", "x": 4.0, "y": 0.0},
            {"id": "P3", "name": "P3", "x": 0.0, "y": 3.0},
            {"id": "P4", "name": "P4", "x": 4.0, "y": 3.0},
        ],
        "members": [
            {"id": "T1", "name": "T1", "start_point": "P1", "end_point": "P2", "material": "M1"},
            {"id": "T2", "name": "T2", "start_point": "P1", "end_point": "P3", "material": "M1"},
            {"id": "T3", "name": "T3", "start_point": "P3", "end_point": "P4", "material": "M1"},
            {"id": "T4", "name": "T4", "start_point": "P2", "end_point": "P4", "material": "M1"},
            {"id": "T5", "name": "T5", "start_point": "P3", "end_point": "P2", "material": "M1"},
        ],
        "materials": [{"id": "M1", "name": "Steel", "A": 0.001, "E": 200.0, "density": 7850.0}],
        "loads": [{"id": "L1", "name": "L1", "point": "P4", "Fx": 0.0, "Fy": -10.0}],
        "supports": [
            {"id": "S1", "name": "S1", "point": "P1", "type": "pin"},
            {"id": "S2", "name": "S2", "point": "P2", "type": "roller_y"},
        ],
    }


def _blank_truss() -> dict:
    return {
        "points": [], "members": [], "loads": [], "supports": [],
        "materials": [{"id": "M1", "name": "Steel", "A": 0.001, "E": 200.0, "density": 7850.0}],
    }


TEMPLATES = [
    {"key": BLANK_TEMPLATE_KEY, "name": "Blank space", "build": _blank_truss},
    {"key": "pratt", "name": "Pratt truss", "build": _pratt_truss},
]


def get_template(key: str) -> dict | None:
    for t in TEMPLATES:
        if t["key"] == key:
            return t["build"]()
    return None