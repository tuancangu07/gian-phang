from nicegui import ui
import numpy as np

# --- THUẬT TOÁN TÍNH TOÁN (Lấy từ truss_solver.py) ---
def solve_truss():
    # Lấy dữ liệu từ giao diện
    nodes_data = []
    for row in nodes_table.rows:
        if row['x'] is not None and row['y'] is not None:
            nodes_data.append(row)
    
    if len(nodes_data) < 2:
        result_label.set_text("Lỗi: Cần ít nhất 2 nút để tính toán.")
        return

    n = len(nodes_data)
    ndof = 2 * n
    pidx = {p['id']: i for i, p in enumerate(nodes_data)}
    
    # 1. Ma trận độ cứng K
    K = np.zeros((ndof, ndof))
    E = 200e9 # Mô đun đàn hồi (Pa)
    A = 0.001 # Diện tích (m2)

    for m in members_table.rows:
        if m['start'] not in pidx or m['end'] not in pidx: continue
        i = pidx[m['start']]
        j = pidx[m['end']]
        dx = nodes_data[j]['x'] - nodes_data[i]['x']
        dy = nodes_data[j]['y'] - nodes_data[i]['y']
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

    # 2. Vector lực F
    F = np.zeros(ndof)
    for l in loads_table.rows:
        if l['node'] in pidx:
            idx = pidx[l['node']]
            F[2*idx]     += l['fx']
            F[2*idx + 1] += l['fy']

    # 3. Điều kiện biên
    fixed = set()
    for s in supports_table.rows:
        if s['node'] in pidx:
            idx = pidx[s['node']]
            if s['type'] == 'pin':
                fixed.add(2*idx); fixed.add(2*idx+1)
            elif s['type'] == 'roller_y':
                fixed.add(2*idx+1)

    free = [d for d in range(ndof) if d not in fixed]
    if not free:
        result_label.set_text("Lỗi: Không có bậc tự do.")
        return

    # 4. Giải hệ phương trình
    try:
        u = np.zeros(ndof)
        u[free] = np.linalg.solve(K[np.ix_(free, free)], F[free])
        
        # Phản lực
        reactions = K @ u - F
        
        # Tính nội lực thanh
        forces_text = ""
        for m in members_table.rows:
            if m['start'] not in pidx or m['end'] not in pidx: continue
            i, j = pidx[m['start']], pidx[m['end']]
            dx = nodes_data[j]['x'] - nodes_data[i]['x']
            dy = nodes_data[j]['y'] - nodes_data[i]['y']
            L = np.hypot(dx, dy)
            c, s = dx / L, dy / L
            u_ij = np.array([u[2*i], u[2*i+1], u[2*j], u[2*j+1]])
            N = (E * A / L) * np.array([-c, -s, c, s]) @ u_ij
            status = "Kéo" if N > 1e-6 else ("Nén" if N < -1e-6 else "0")
            forces_text += f"Thanh {m['start']}-{m['end']}: N = {N/1000:.2f} kN ({status})\n"
            
        result_label.set_text(f"Tính toán thành công!\n\nNội lực:\n{forces_text}")
    except np.linalg.LinAlgError:
        result_label.set_text("Lỗi: Kết cấu không ổn định (biến hình).")

# --- GIAO DIỆN ---
ui.page_title("Phân tích Giàn phẳng - Full Python")

with ui.header().classes('bg-blue-8 text-white'):
    ui.label('PHÂN TÍCH GIÀN PHẲNG 2D').classes('text-xl font-bold')

with ui.row().classes('w-full no-wrap'):
    # Cột trái: Nhập liệu
    with ui.column().classes('w-1/2'):
        ui.label('1. Tọa độ các nút (Nodes)').classes('text-lg font-bold mt-4')
        nodes_table = ui.table(
            columns=[
                {'name': 'id', 'label': 'Tên nút', 'field': 'id', 'align': 'left', 'editable': True},
                {'name': 'x', 'label': 'X (m)', 'field': 'x', 'align': 'left', 'editable': True},
                {'name': 'y', 'label': 'Y (m)', 'field': 'y', 'align': 'left', 'editable': True},
            ],
            rows=[
                {'id': 'P1', 'x': 0.0, 'y': 0.0},
                {'id': 'P2', 'x': 4.0, 'y': 0.0},
            ],
            row_key='id'
        ).classes('w-full')

        ui.label('2. Thanh (Members)').classes('text-lg font-bold mt-4')
        members_table = ui.table(
            columns=[
                {'name': 'start', 'label': 'Nút đầu', 'field': 'start', 'align': 'left', 'editable': True},
                {'name': 'end', 'label': 'Nút cuối', 'field': 'end', 'align': 'left', 'editable': True},
            ],
            rows=[{'start': 'P1', 'end': 'P2'}],
            row_key='start'
        ).classes('w-full')

    # Cột phải: Lực và Liên kết
    with ui.column().classes('w-1/2'):
        ui.label('3. Lực tập trung (Loads)').classes('text-lg font-bold mt-4')
        loads_table = ui.table(
            columns=[
                {'name': 'node', 'label': 'Tại nút', 'field': 'node', 'align': 'left', 'editable': True},
                {'name': 'fx', 'label': 'Fx (kN)', 'field': 'fx', 'align': 'left', 'editable': True},
                {'name': 'fy', 'label': 'Fy (kN)', 'field': 'fy', 'align': 'left', 'editable': True},
            ],
            rows=[{'node': 'P2', 'fx': 0.0, 'fy': -10.0}],
            row_key='node'
        ).classes('w-full')

        ui.label('4. Liên kết (Supports)').classes('text-lg font-bold mt-4')
        supports_table = ui.table(
            columns=[
                {'name': 'node', 'label': 'Tại nút', 'field': 'node', 'align': 'left', 'editable': True},
                {'name': 'type', 'label': 'Loại', 'field': 'type', 'align': 'left', 'editable': True},
            ],
            rows=[
                {'node': 'P1', 'type': 'pin'},
                {'node': 'P2', 'type': 'roller_y'},
            ],
            row_key='node'
        ).classes('w-full')

ui.separator()
ui.button('TÍNH TOÁN', on_click=solve_truss).classes('w-full h-12 text-lg font-bold bg-green-6')

with ui.card().classes('w-full mt-4'):
    result_label = ui.label('Nhấn nút TÍNH TOÁN để xem kết quả.').classes('whitespace-pre-wrap font-mono')

ui.run(title="Truss Analysis Python", port=8000)