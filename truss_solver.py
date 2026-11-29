"""
Giải giàn phẳng 2D bằng phương pháp độ cứng (direct stiffness method).
"""
import numpy as np
from dataclasses import dataclass


@dataclass
class SolveResult:
    status: str
    status_text: str
    displacements: dict
    member_forces: dict
    reactions: dict
    issues: list[str]


def solve_truss(truss: dict) -> SolveResult:
    points = truss.get("points", [])
    members = truss.get("members", [])
    loads = truss.get("loads", [])
    supports = truss.get("supports", [])
    materials = {m["id"]: m for m in truss.get("materials", [])}

    issues = []

    if len(points) < 2:
        return SolveResult("invalid_input", "Cần ít nhất 2 nút", {}, {}, {}, issues)
    if not members:
        return SolveResult("invalid_input", "Chưa có thanh nào", {}, {}, {}, issues)
    if not supports:
        return SolveResult("unstable_external", "Thiếu liên kết", {}, {}, {}, issues)

    pidx = {p["id"]: i for i, p in enumerate(points)}
    n = len(points)
    ndof = 2 * n

    K = np.zeros((ndof, ndof))
    for m in members:
        i = pidx[m["start_point"]]
        j = pidx[m["end_point"]]
        pi, pj = points[i], points[j]
        dx, dy = pj["x"] - pi["x"], pj["y"] - pi["y"]
        L = np.hypot(dx, dy)
        if L < 1e-12:
            issues.append(f"Thanh {m['id']} có chiều dài 0")
            continue
        mat = materials.get(m["material"])
        if not mat:
            issues.append(f"Thanh {m['id']} tham chiếu vật liệu không tồn tại")
            continue
        EA_L = (mat["E"] * 1e9) * mat["A"] / L
        c, s = dx / L, dy / L
        k = EA_L * np.array([
            [ c*c,  c*s, -c*c, -c*s],
            [ c*s,  s*s, -c*s, -s*s],
            [-c*c, -c*s,  c*c,  c*s],
            [-c*s, -s*s,  c*s,  s*s],
        ])
        dofs = [2*i, 2*i+1, 2*j, 2*j+1]
        for a in range(4):
            for b in range(4):
                K[dofs[a], dofs[b]] += k[a, b]

    F = np.zeros(ndof)
    for l in loads:
        if l["point"] in pidx:
            idx = pidx[l["point"]]
            F[2*idx]     += l.get("Fx", 0.0)
            F[2*idx + 1] += l.get("Fy", 0.0)

    fixed = set()
    for s in supports:
        if s["point"] not in pidx:
            continue
        idx = pidx[s["point"]]
        if s["type"] == "pin":
            fixed.add(2*idx); fixed.add(2*idx + 1)
        elif s["type"] == "roller_y":
            fixed.add(2*idx + 1)
        elif s["type"] == "roller_x":
            fixed.add(2*idx)

    free = [d for d in range(ndof) if d not in fixed]

    if len(free) > 0:
        Kff = K[np.ix_(free, free)]
        if np.linalg.matrix_rank(Kff) < len(free):
            return SolveResult(
                "unstable_internal", "Kết cấu không ổn định (biến hình)",
                {}, {}, {}, issues + ["Ma trận độ cứng suy biến"],
            )
    else:
        return SolveResult("indeterminate", "Không có bậc tự do", {}, {}, {}, issues)

    u = np.zeros(ndof)
    try:
        u[free] = np.linalg.solve(K[np.ix_(free, free)], F[free])
    except np.linalg.LinAlgError:
        return SolveResult("unstable_internal", "Ma trận suy biến", {}, {}, {}, issues)

    reactions_vec = K @ u - F
    reactions = {}
    for s in supports:
        idx = pidx[s["point"]]
        reactions[s["point"]] = (float(reactions_vec[2*idx]), float(reactions_vec[2*idx + 1]))

    member_forces = {}
    for m in members:
        i = pidx[m["start_point"]]
        j = pidx[m["end_point"]]
        pi, pj = points[i], points[j]
        dx, dy = pj["x"] - pi["x"], pj["y"] - pi["y"]
        L = np.hypot(dx, dy)
        mat = materials[m["material"]]
        EA_L = (mat["E"] * 1e9) * mat["A"] / L
        c, s = dx / L, dy / L
        u_ij = np.array([u[2*i], u[2*i+1], u[2*j], u[2*j+1]])
        N = EA_L * np.array([-c, -s, c, s]) @ u_ij
        member_forces[m["id"]] = float(N)

    displacements = {p["id"]: (float(u[2*pidx[p["id"]]]), float(u[2*pidx[p["id"]] + 1])) for p in points}

    return SolveResult("solved", "Đã giải xong", displacements, member_forces, reactions, issues)