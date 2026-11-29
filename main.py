import uuid
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

from models import Truss, CreateTrussRequest, CreateTrussResponse
from truss_solver import solve_truss
from i18n import get_i18n
from templates_data import TEMPLATES, get_template, BLANK_TEMPLATE_KEY

app = FastAPI(title="Truss Analysis")

TRUSSES: dict[str, Truss] = {}

STATIC = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/")
async def index():
    return FileResponse(STATIC / "index.html")


@app.get("/api/languages")
async def languages():
    return {"en": "English", "vi": "Tiếng Việt"}


@app.get("/api/i18n/{lang}")
async def i18n(lang: str):
    return get_i18n(lang)


@app.get("/api/templates")
async def templates():
    return [{"key": t["key"], "name": t["name"]} for t in TEMPLATES]


@app.post("/api/trusses", response_model=CreateTrussResponse)
async def create_truss(req: CreateTrussRequest):
    if req.truss is not None:
        truss = req.truss
    elif req.template is not None:
        data = get_template(req.template)
        if data is None:
            raise HTTPException(404, f"Template '{req.template}' không tồn tại")
        truss = Truss(**data)
    else:
        truss = Truss(**get_template(BLANK_TEMPLATE_KEY))

    tid = str(uuid.uuid4())
    TRUSSES[tid] = truss
    return CreateTrussResponse(id=tid, truss=truss)


@app.put("/api/trusses/{tid}")
async def update_truss(tid: str, truss: Truss):
    if tid not in TRUSSES:
        raise HTTPException(404, "Truss không tồn tại")
    TRUSSES[tid] = truss
    return {"ok": True}


@app.get("/api/trusses/{tid}/view")
async def view(tid: str, mode: str = "overview", lang: str = "en", target: str | None = None):
    if tid not in TRUSSES:
        raise HTTPException(404, "Truss không tồn tại")

    truss = TRUSSES[tid]
    result = solve_truss(truss.model_dump())
    items = []
    pt_map = {p.id: p for p in truss.points}

    for m in truss.members:
        a = pt_map.get(m.start_point)
        b = pt_map.get(m.end_point)
        if not a or not b: continue
        N = result.member_forces.get(m.id, 0.0)
        role = "member" if result.status != "solved" else ("member_zero" if abs(N) < 1e-6 else ("member_tension" if N > 0 else "member_compression"))
        items.append({"type": "line", "x1": a.x, "y1": a.y, "x2": b.x, "y2": b.y, "width": 3, "role": role, "ref": {"kind": "member", "id": m.id}})

    for p in truss.points:
        items.append({"type": "dot", "x": p.x, "y": p.y, "radius": 6, "role": "node", "ref": {"kind": "joint", "id": p.id}})
        items.append({"type": "label", "x": p.x, "y": p.y, "dx": 8, "dy": -8, "anchor": "start", "size": 12, "bold": True, "role": "label_node", "text": p.name or p.id})

    for l in truss.loads:
        p = pt_map.get(l.point)
        if not p: continue
        import math
        if math.hypot(l.Fx, l.Fy) < 1e-9: continue
        ex, ey = p.x + l.Fx, p.y + l.Fy
        items.append({"type": "arrow", "x1": ex, "y1": ey, "x2": p.x, "y2": p.y, "width": 2, "role": "force_load"})

    xs = [p.x for p in truss.points] or [0]
    ys = [p.y for p in truss.points] or [0]
    bounds = [min(xs) - 1, min(ys) - 1, max(xs) + 1, max(ys) + 1]

    panels = []
    if result.status == "solved":
        panels.append({
            "title": "Nội lực thanh",
            "columns": ["Thanh", "N (kN)", "Trạng thái"],
            "rows": [[m.id, f"{result.member_forces[m.id]:.3f}", "Kéo" if result.member_forces[m.id] > 1e-6 else ("Nén" if result.member_forces[m.id] < -1e-6 else "0")] for m in truss.members],
        })
        panels.append({
            "title": "Phản lực",
            "columns": ["Nút", "Rx", "Ry"],
            "rows": [[pid, f"{r[0]:.3f}", f"{r[1]:.3f}"] for pid, r in result.reactions.items()],
        })

    return {
        "mode": mode, "status": result.status, "status_text": result.status_text, "issues": result.issues,
        "scene": {"mode": mode, "title": "Giàn" if mode == "overview" else f"Chi tiết {target}", "bounds": bounds, "items": items},
        "panels": panels,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)