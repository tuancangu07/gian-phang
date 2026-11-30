from nicegui import ui
import numpy as np

# ==========================================
# PHẦN 1: LÕI TÍNH TOÁN (TRUSS SOLVER)
# ==========================================
def solve_truss_logic(points, members, loads, supports):
    """Hàm giải giàn phẳng 2D bằng phương pháp ma trận độ cứng."""
    if len(points) < 2:
        return {"status": "error", "message": "Cần ít nhất 2 nút."}
    
    n = len(points)
    ndof = 2 * n
    pidx = {p['id']: i for i, p in enumerate(points)}
    
    K = np.zeros((ndof, ndof))
    E = 200e9 # Mô đun đàn hồi (Pa) - Mặc định
    A = 0.001 # Diện tích (m2) - Mặc định

    # Xây dựng ma trận độ cứng K
    for m in members:
        if m['start'] not in pidx or m['end'] not in pidx: 
            continue
        i, j = pidx[m['start']], pidx[m['end']]
        dx = points[j]['x'] - points[i]['x']
        dy = points[j]['y'] - points[i]['y']
        L = np.hypot(dx, dy)
        if L == 0: continue
        
        EA_L = E * A / L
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

    # Vector lực F
    F = np.zeros(ndof)
    for l in loads:
        if l['node'] in pidx:
            idx = pidx[l['node']]
            F[2*idx]     += l['fx']
            F[2*idx + 1] += l['fy']

    # Điều kiện biên
    fixed = set()
    for s in supports:
        if s['node'] in pidx:
            idx = pidx[s['node']]
            if s['type'] == 'pin':
                fixed.add(2*idx); fixed.add(2*idx+1)
            elif s['type'] == 'roller_y':
                fixed.add(2*idx+1)
            elif s['type'] == 'roller_x':
                fixed.add(2*idx)

    free = [d for d in range(ndof) if d not in fixed]
    if not free:
        return {"status": "error", "message": "Không có bậc tự do (kết cấu bị ngàm cứng)."}

    # Giải hệ phương trình
    try:
        u = np.zeros(ndof)
        u[free] = np.linalg.solve(K[np.ix_(free, free)], F[free])
        reactions = K @ u - F
        
        forces = []
        for m in members:
            if m['start'] not in pidx or m['end'] not in pidx: continue
            i, j = pidx[m['start']], pidx[m['end']]
            dx = points[j]['x'] - points[i]['x']
            dy = points[j]['y'] - points[i]['y']
            L = np.hypot(dx, dy)
            c, s = dx / L, dy / L
            u_ij = np.array([u[2*i], u[2*i+1], u[2*j], u[2*j+1]])
            N = (E * A / L) * np.array([-c, -s, c, s]) @ u_ij
            status = "Kéo" if N > 1e-6 else ("Nén" if N < -1e-6 else "0")
            forces.append({"member": f"{m['start']}-{m['end']}", "N": N/1000, "status": status})
            
        return {"status": "success", "forces": forces}
    except np.linalg.LinAlgError:
        return {"status": "error", "message": "Kết cấu không ổn định (biến hình)."}

# ==========================================
# PHẦN 2: GIAO DIỆN NGƯỜI DÙNG (UI)
# ==========================================
def run_analysis():
    # Lấy dữ liệu từ bảng
    pts = nodes_table.rows
    mems = members_table.rows
    lds = loads_table.rows
    sups = supports_table.rows
    
    # Gọi hàm tính toán
    result = solve_truss_logic(pts, mems, lds, sups)
    
    # Hiển thị kết quả
    if result["status"] == "success":
        text = "TÍNH TOÁN THÀNH CÔNG!\n\n"
        text += "NỘI LỰC CÁC THANH:\n"
        for f in result["forces"]:
            text += f" - Thanh {f['member']}: {f['N']:.2f} kN ({f['status']})\n"
        result_label.set_text(text)
        result_label.classes(replace='text-green-600')
    else:
        result_label.set_text(f"LỖI: {result['message']}")
        result_label.classes(replace='text-red-600')

ui.page_title("Phân tích Giàn phẳng 2D")

with ui.header().classes('bg-blue-800 text-white'):
    ui.label('CHƯƠNG TRÌNH PHÂN TÍCH GIÀN PHẲNG 2D').classes('text-xl font-bold')

with ui.row().classes('w-full no-wrap gap-4 p-4'):
    
    # CỘT TRÁI
    with ui.column().classes('w-1/2'):
        ui.label('1. Tọa độ các nút (Nodes)').classes('text-lg font-bold mt-2')
        nodes_table = ui.table(
            columns=[
                {'name': 'id', 'label': 'Mã nút', 'field': 'id', 'align': 'left', 'editable': True},
                {'name': 'x', 'label': 'X (m)', 'field': 'x', 'align': 'left', 'editable': True},
                {'name': 'y', 'label': 'Y (m)', 'field': 'y', 'align': 'left', 'editable': True},
            ],
            rows=[{'id': 'A', 'x': 0.0, 'y': 0.0}, {'id': 'B', 'x': 4.0, 'y': 0.0}],
            row_key='id'
        ).classes('w-full')

        ui.label('2. Thanh (Members)').classes('text-lg font-bold mt-4')
        members_table = ui.table(
            columns=[
                {'name': 'start', 'label': 'Nút đầu', 'field': 'start', 'align': 'left', 'editable': True},
                {'name': 'end', 'label': 'Nút cuối', 'field': 'end', 'align': 'left', 'editable': True},
            ],
            rows=[{'start': 'A', 'end': 'B'}],
            row_key='start'
        ).classes('w-full')

    # CỘT PHẢI
    with ui.column().classes('w-1/2'):
        ui.label('3. Lực tập trung (Loads)').classes('text-lg font-bold mt-2')
        loads_table = ui.table(
            columns=[
                {'name': 'node', 'label': 'Tại nút', 'field': 'node', 'align': 'left', 'editable': True},
                {'name': 'fx', 'label': 'Fx (kN)', 'field': 'fx', 'align': 'left', 'editable': True},
                {'name': 'fy', 'label': 'Fy (kN)', 'field': 'fy', 'align': 'left', 'editable': True},
            ],
            rows=[{'node': 'B', 'fx': 0.0, 'fy': -10.0}],
            row_key='node'
        ).classes('w-full')

        ui.label('4. Liên kết (Supports)').classes('text-lg font-bold mt-4')
        supports_table = ui.table(
            columns=[
                {'name': 'node', 'label': 'Tại nút', 'field': 'node', 'align': 'left', 'editable': True},
                {'name': 'type', 'label': 'Loại', 'field': 'type', 'align': 'left', 'editable': True},
            ],
            rows=[
                {'node': 'A', 'type': 'pin'},
                {'node': 'B', 'type': 'roller_y'},
            ],
            row_key='node'
        ).classes('w-full')

with ui.row().classes('w-full justify-center mt-4'):
    ui.button('TÍNH TOÁN', on_click=run_analysis).classes('w-64 h-12 text-lg font-bold bg-green-600 text-white')

with ui.card().classes('w-full mt-4 bg-gray-50 border'):
    result_label = ui.label('Nhấn nút TÍNH TOÁN để xem kết quả.').classes('whitespace-pre-wrap font-mono text-gray-800 text-base')

if __name__ == '__main__':
    ui.run(title="Truss Analysis", port=8000)
