""" ===============================================================================
2D-Truss-Solver: Giao diện PySide6 Tổng hợp (Consolidated Desktop UI)
===============================================================================
Dự án: Phần mềm Phân tích Hệ Giàn Phẳng 2D (HCMUT Projects)
Tổng hợp từ các mô-đun:
- trussapp/desktop/main_window.py
- trussapp/desktop/canvas.py
- trussapp/desktop/editors.py
- trussapp/desktop/controller.py
- trussapp/presentation/panels.py
- trussapp/presentation/scene.py
- trussapp/presentation/i18n.py
===============================================================================
"""

import sys
import math
from typing import Dict, List, Optional, Tuple, Any

from PySide6.QtCore import Qt, QRectF, QPointF, Signal
from PySide6.QtGui import (
    QPainter, QPen, QBrush, QColor, QFont, QPolygonF, QKeySequence, QAction
)
from PySide6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, QGridLayout,
    QSplitter, QTabWidget, QTableWidget, QTableWidgetItem, QLabel, QLineEdit,
    QComboBox, QDoubleSpinBox, QPushButton, QGroupBox, QHeaderView, QMessageBox,
    QStatusBar, QToolBar, QFrame, QGraphicsView, QGraphicsScene, QGraphicsItem,
    QGraphicsItemGroup
)

# -----------------------------------------------------------------------------
# 1. HỆ THỐNG ĐA NGÔN NGỮ (i18n.py)
# -----------------------------------------------------------------------------
TRANSLATIONS = {
    "vi": {
        "app_title": "Phần mềm Phân tích Hệ Giàn Phẳng 2D - PySide6 UI",
        "tab_points": "Nút (Points)",
        "tab_members": "Thanh (Members)",
        "tab_materials": "Vật liệu (Materials)",
        "tab_loads": "Tải trọng (Loads)",
        "tab_supports": "Gối tựa (Supports)",
        "btn_add": "Thêm",
        "btn_delete": "Xóa",
        "btn_clear": "Xóa hết",
        "btn_solve": "Phân tích Hệ Giàn",
        "btn_back_overview": "Quay lại Sơ đồ Tổng thể (Esc)",
        "status_ready": "Sẵn sàng nhập dữ liệu.",
        "status_solved": "Đã giải xong hệ giàn thành công.",
        "status_invalid": "Dữ liệu đầu vào không hợp lệ!",
        "status_unstable_ext": "Hệ mất ổn định ngoài (thiếu liên kết gối tựa).",
        "status_unstable_int": "Hệ mất ổn định trong (tạo cơ cấu).",
        "status_indeterminate": "Hệ siêu tĩnh (chưa hỗ trợ trong phương pháp tĩnh học).",
        "col_id": "ID",
        "col_name": "Tên",
        "col_x": "X (m)",
        "col_y": "Y (m)",
        "col_start": "Nút đầu",
        "col_end": "Nút cuối",
        "col_material": "Vật liệu",
        "col_area": "A (m²)",
        "col_e": "E (10⁹ Pa)",
        "col_density": "Khối lượng riêng (kg/m³)",
        "col_point": "Tại Nút",
        "col_fx": "Fx (N)",
        "col_fy": "Fy (N)",
        "col_type": "Loại Gối",
        "col_rx": "Rx (N)",
        "col_ry": "Ry (N)",
        "col_force": "Ứng lực N (N)",
        "col_state": "Trạng thái",
        "state_tension": "Kéo (+)",
        "state_compression": "Nén (-)",
        "state_zero": "Thanh 0",
        "panel_results": "Bảng Kết quả Phân tích",
        "panel_mode_joint": "Sơ đồ Tách Nút: ",
        "panel_mode_member": "Chi tiết Thanh: ",
        "support_pin": "Gối cố định (Pin)",
        "support_roller_y": "Gối con lăn Y (Roller Y)",
        "support_roller_x": "Gối con lăn X (Roller X)",
    },
    "en": {
        "app_title": "2D Truss Solver - PySide6 UI",
        "tab_points": "Nodes / Points",
        "tab_members": "Members",
        "tab_materials": "Materials",
        "tab_loads": "Loads",
        "tab_supports": "Supports",
        "btn_add": "Add",
        "btn_delete": "Delete",
        "btn_clear": "Clear All",
        "btn_solve": "Analyze Truss",
        "btn_back_overview": "Back to Overview (Esc)",
        "status_ready": "Ready for input.",
        "status_solved": "Truss analyzed successfully.",
        "status_invalid": "Invalid input data!",
        "status_unstable_ext": "Externally unstable system.",
        "status_unstable_int": "Internally unstable system.",
        "status_indeterminate": "Indeterminate system (not supported).",
        "col_id": "ID",
        "col_name": "Name",
        "col_x": "X (m)",
        "col_y": "Y (m)",
        "col_start": "Start Node",
        "col_end": "End Node",
        "col_material": "Material",
        "col_area": "A (m²)",
        "col_e": "E (10⁹ Pa)",
        "col_density": "Density (kg/m³)",
        "col_point": "Node",
        "col_fx": "Fx (N)",
        "col_fy": "Fy (N)",
        "col_type": "Support Type",
        "col_rx": "Rx (N)",
        "col_ry": "Ry (N)",
        "col_force": "Axial Force N (N)",
        "col_state": "State",
        "state_tension": "Tension (+)",
        "state_compression": "Compression (-)",
        "state_zero": "Zero Force",
        "panel_results": "Analysis Results Panel",
        "panel_mode_joint": "Isolated Joint Diagram: ",
        "panel_mode_member": "Member Details: ",
        "support_pin": "Pin Support",
        "support_roller_y": "Roller Y Support",
        "support_roller_x": "Roller X Support",
    }
}

# -----------------------------------------------------------------------------
# 2. VÙNG VẼ VÀ TRỰC QUAN HÓA SƠ ĐỒ (canvas.py & scene.py)
# -----------------------------------------------------------------------------
class TrussCanvas(QGraphicsView):
    """Vùng vẽ hiển thị sơ đồ tổng thể hệ giàn hoặc sơ đồ tách nút/thanh."""
    object_selected = Signal(str, str)  # (type: 'joint'/'member', id)

    def __init__(self, parent=None):
        super().__init__(parent)
        self.scene = QGraphicsScene(self)
        self.setScene(self.scene)
        self.setRenderHint(QPainter.Antialiasing)
        self.setViewportUpdateMode(QGraphicsView.FullViewportUpdate)
        self.view_mode = "overview"  # 'overview', 'joint', 'member'
        self.selected_target = None
        
        # Dữ liệu mô hình
        self.points = {}    # id -> (name, x, y)
        self.members = {}   # id -> (name, start_id, end_id)
        self.loads = {}     # id -> (name, point_id, fx, fy)
        self.supports = {}  # id -> (name, point_id, type)
        self.results = None # dict phản lực & ứng lực

        self.scale_factor = 40.0  # Tỷ lệ pixel / mét
        self.offset_x = 100.0
        self.offset_y = 300.0

    def set_data(self, points, members, loads, supports, results=None):
        self.points = points
        self.members = members
        self.loads = loads
        self.supports = supports
        self.results = results
        self.redraw()

    def set_view_mode(self, mode: str, target: Optional[str] = None):
        self.view_mode = mode
        self.selected_target = target
        self.redraw()

    def redraw(self):
        self.scene.clear()
        if self.view_mode == "joint" and self.selected_target:
            self._draw_isolated_joint(self.selected_target)
            return

        # Vẽ hệ trục tọa độ
        self._draw_axes()

        # 1. Vẽ các thanh
        for m_id, (m_name, p1_id, p2_id) in self.members.items():
            if p1_id in self.points and p2_id in self.points:
                _, x1, y1 = self.points[p1_id]
                _, x2, y2 = self.points[p2_id]
                sx1, sy1 = self.to_screen(x1, y1)
                sx2, sy2 = self.to_screen(x2, y2)
                
                pen = QPen(QColor(60, 60, 60), 3)
                if self.results and "members" in self.results:
                    N = self.results["members"].get(m_id, 0.0)
                    if N > 1e-3:
                        pen = QPen(QColor(220, 50, 50), 4)  # Kéo: Đỏ
                    elif N < -1e-3:
                        pen = QPen(QColor(30, 100, 220), 4) # Nén: Xanh dương
                
                line = self.scene.addLine(sx1, sy1, sx2, sy2, pen)
                line.setToolTip(f"Thanh {m_name}")
                
                # Nhãn tên thanh
                mx, my = (sx1 + sx2) / 2, (sy1 + sy2) / 2
                text = self.scene.addText(m_name, QFont("Arial", 9, QFont.Bold))
                text.setPos(mx - 10, my - 15)
                text.setDefaultTextColor(QColor(80, 80, 80))

        # 2. Vẽ gối tựa tại các nút
        for s_id, (s_name, p_id, s_type) in self.supports.items():
            if p_id in self.points:
                _, px, py = self.points[p_id]
                sx, sy = self.to_screen(px, py)
                self._draw_support_icon(sx, sy, s_type)

        # 3. Vẽ tải trọng ngoài (Vector lực)
        for l_id, (l_name, p_id, fx, fy) in self.loads.items():
            if p_id in self.points:
                _, px, py = self.points[p_id]
                sx, sy = self.to_screen(px, py)
                self._draw_arrow(sx, sy, fx, fy, QColor(200, 30, 30), f"{l_name} ({fx},{fy})N")

        # 4. Vẽ phản lực nếu có kết quả
        if self.results and "reactions" in self.results:
            for p_id, (rx, ry) in self.results["reactions"].items():
                if p_id in self.points:
                    _, px, py = self.points[p_id]
                    sx, sy = self.to_screen(px, py)
                    if abs(rx) > 1e-3 or abs(ry) > 1e-3:
                        self._draw_arrow(sx, sy, -rx, -ry, QColor(0, 150, 0), f"R ({rx:.1f}, {ry:.1f})N")

        # 5. Vẽ các nút
        for p_id, (p_name, px, py) in self.points.items():
            sx, sy = self.to_screen(px, py)
            node = self.scene.addEllipse(sx - 6, sy - 6, 12, 12, QPen(Qt.black, 2), QBrush(QColor(255, 200, 0)))
            text = self.scene.addText(p_name, QFont("Arial", 10, QFont.Bold))
            text.setPos(sx + 8, sy - 12)

    def _draw_isolated_joint(self, joint_id: str):
        """Vẽ sơ đồ tách nút chi tiết (Method of Joints)."""
        if joint_id not in self.points:
            return
        
        p_name, px, py = self.points[joint_id]
        cx, cy = 250.0, 200.0 # Tâm nút
        self.scene.addEllipse(cx - 10, cy - 10, 20, 20, QPen(Qt.black, 2), QBrush(QColor(255, 180, 0)))
        t = self.scene.addText(f"NÚT {p_name} (TÁCH NÚT)", QFont("Arial", 12, QFont.Bold))
        t.setPos(cx - 60, cy - 160)

        # Vẽ lực tác dụng từ các thanh nối vào nút
        for m_id, (m_name, p1_id, p2_id) in self.members.items():
            other_id = None
            if p1_id == joint_id:
                other_id = p2_id
            elif p2_id == joint_id:
                other_id = p1_id
                
            if other_id and other_id in self.points:
                _, ox, oy = self.points[other_id]
                dx, dy = ox - px, oy - py
                angle = math.atan2(dy, dx)
                N = self.results["members"].get(m_id, 0.0) if self.results else 0.0
                
                length = 70.0
                ex = cx + length * math.cos(angle)
                ey = cy - length * math.sin(angle)
                pen = QPen(QColor(200, 0, 0) if N >= 0 else QColor(0, 80, 200), 3)
                self.scene.addLine(cx, cy, ex, ey, pen)
                
                lbl = self.scene.addText(f"N_{m_name} = {N:.1f} N", QFont("Arial", 9, QFont.Bold))
                lbl.setPos(ex + 5, ey - 10)

    def _draw_axes(self):
        pen = QPen(QColor(180, 180, 180), 1, Qt.DashLine)
        self.scene.addLine(0, self.offset_y, 600, self.offset_y, pen)
        self.scene.addLine(self.offset_x, 0, self.offset_x, 500, pen)

    def _draw_support_icon(self, sx, sy, s_type):
        pen = QPen(Qt.black, 2)
        if s_type == "pin":
            poly = QPolygonF([QPointF(sx, sy), QPointF(sx - 10, sy + 15), QPointF(sx + 10, sy + 15)])
            self.scene.addPolygon(poly, pen, QBrush(QColor(150, 150, 150)))
        elif s_type == "roller_y":
            poly = QPolygonF([QPointF(sx, sy), QPointF(sx - 10, sy + 12), QPointF(sx + 10, sy + 12)])
            self.scene.addPolygon(poly, pen, QBrush(QColor(200, 200, 200)))
            self.scene.addEllipse(sx - 8, sy + 13, 6, 6, pen)
            self.scene.addEllipse(sx + 2, sy + 13, 6, 6, pen)
        elif s_type == "roller_x":
            poly = QPolygonF([QPointF(sx, sy), QPointF(sx - 12, sy - 10), QPointF(sx - 12, sy + 10)])
            self.scene.addPolygon(poly, pen, QBrush(QColor(200, 200, 200)))

    def _draw_arrow(self, sx, sy, fx, fy, color, text):
        if abs(fx) < 1e-3 and abs(fy) < 1e-3:
            return
        angle = math.atan2(fy, fx)
        length = 50.0
        ex = sx + length * math.cos(angle)
        ey = sy - length * math.sin(angle)
        pen = QPen(color, 2.5)
        self.scene.addLine(sx, sy, ex, ey, pen)
        lbl = self.scene.addText(text, QFont("Arial", 8, QFont.Bold))
        lbl.setPos(ex, ey)

    def to_screen(self, x, y):
        return self.offset_x + x * self.scale_factor, self.offset_y - y * self.scale_factor

# -----------------------------------------------------------------------------
# 3. BẢNG BIÊN TẬP ĐẦU VÀO (editors.py)
# -----------------------------------------------------------------------------
class InputEditorsWidget(QTabWidget):
    """Bảng nhập dữ liệu nút, thanh, vật liệu, tải trọng, gối tựa."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.lang = "vi"
        
        # Tab Nút
        self.tab_points = QWidget()
        self._setup_points_tab()
        self.addTab(self.tab_points, TRANSLATIONS["vi"]["tab_points"])

        # Tab Thanh
        self.tab_members = QWidget()
        self._setup_members_tab()
        self.addTab(self.tab_members, TRANSLATIONS["vi"]["tab_members"])

        # Tab Tải trọng
        self.tab_loads = QWidget()
        self._setup_loads_tab()
        self.addTab(self.tab_loads, TRANSLATIONS["vi"]["tab_loads"])

        # Tab Gối tựa
        self.tab_supports = QWidget()
        self._setup_supports_tab()
        self.addTab(self.tab_supports, TRANSLATIONS["vi"]["tab_supports"])

    def _setup_points_tab(self):
        layout = QVBoxLayout(self.tab_points)
        self.table_points = QTableWidget(0, 4)
        self.table_points.setHorizontalHeaderLabels(["ID", "Tên Nút", "X (m)", "Y (m)"])
        self.table_points.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        layout.addWidget(self.table_points)

        form = QHBoxLayout()
        self.txt_p_name = QLineEdit()
        self.txt_p_name.setPlaceholderText("Tên nút (vd: A)")
        self.spn_p_x = QDoubleSpinBox()
        self.spn_p_x.setRange(-1000, 1000)
        self.spn_p_y = QDoubleSpinBox()
        self.spn_p_y.setRange(-1000, 1000)
        
        btn_add = QPushButton("Thêm Nút")
        btn_add.clicked.connect(self._add_point)
        
        form.addWidget(QLabel("Tên:"))
        form.addWidget(self.txt_p_name)
        form.addWidget(QLabel("X:"))
        form.addWidget(self.spn_p_x)
        form.addWidget(QLabel("Y:"))
        form.addWidget(self.spn_p_y)
        form.addWidget(btn_add)
        layout.addLayout(form)

    def _add_point(self):
        name = self.txt_p_name.text().strip()
        if not name:
            return
        row = self.table_points.rowCount()
        self.table_points.insertRow(row)
        p_id = f"P{row+1}"
        self.table_points.setItem(row, 0, QTableWidgetItem(p_id))
        self.table_points.setItem(row, 1, QTableWidgetItem(name))
        self.table_points.setItem(row, 2, QTableWidgetItem(str(self.spn_p_x.value())))
        self.table_points.setItem(row, 3, QTableWidgetItem(str(self.spn_p_y.value())))
        self.txt_p_name.clear()

    def _setup_members_tab(self):
        layout = QVBoxLayout(self.tab_members)
        self.table_members = QTableWidget(0, 4)
        self.table_members.setHorizontalHeaderLabels(["ID", "Tên Thanh", "Nút Đầu", "Nút Cuối"])
        self.table_members.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        layout.addWidget(self.table_members)

        form = QHBoxLayout()
        self.txt_m_name = QLineEdit()
        self.txt_m_name.setPlaceholderText("Thanh (vd: AB)")
        self.cmb_m_start = QComboBox()
        self.cmb_m_end = QComboBox()
        
        btn_add = QPushButton("Thêm Thanh")
        btn_add.clicked.connect(self._add_member)
        
        form.addWidget(QLabel("Tên:"))
        form.addWidget(self.txt_m_name)
        form.addWidget(QLabel("Từ:"))
        form.addWidget(self.cmb_m_start)
        form.addWidget(QLabel("Đến:"))
        form.addWidget(self.cmb_m_end)
        form.addWidget(btn_add)
        layout.addLayout(form)

    def _add_member(self):
        name = self.txt_m_name.text().strip()
        start = self.cmb_m_start.currentText()
        end = self.cmb_m_end.currentText()
        if not name or not start or not end or start == end:
            return
        row = self.table_members.rowCount()
        self.table_members.insertRow(row)
        m_id = f"M{row+1}"
        self.table_members.setItem(row, 0, QTableWidgetItem(m_id))
        self.table_members.setItem(row, 1, QTableWidgetItem(name))
        self.table_members.setItem(row, 2, QTableWidgetItem(start))
        self.table_members.setItem(row, 3, QTableWidgetItem(end))
        self.txt_m_name.clear()

    def _setup_loads_tab(self):
        layout = QVBoxLayout(self.tab_loads)
        self.table_loads = QTableWidget(0, 4)
        self.table_loads.setHorizontalHeaderLabels(["ID", "Tại Nút", "Fx (N)", "Fy (N)"])
        self.table_loads.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        layout.addWidget(self.table_loads)

        form = QHBoxLayout()
        self.cmb_l_point = QComboBox()
        self.spn_l_fx = QDoubleSpinBox()
        self.spn_l_fx.setRange(-1e6, 1e6)
        self.spn_l_fy = QDoubleSpinBox()
        self.spn_l_fy.setRange(-1e6, 1e6)
        
        btn_add = QPushButton("Thêm Tải")
        btn_add.clicked.connect(self._add_load)
        
        form.addWidget(QLabel("Nút:"))
        form.addWidget(self.cmb_l_point)
        form.addWidget(QLabel("Fx:"))
        form.addWidget(self.spn_l_fx)
        form.addWidget(QLabel("Fy:"))
        form.addWidget(self.spn_l_fy)
        form.addWidget(btn_add)
        layout.addLayout(form)

    def _add_load(self):
        p_id = self.cmb_l_point.currentText()
        if not p_id:
            return
        row = self.table_loads.rowCount()
        self.table_loads.insertRow(row)
        l_id = f"L{row+1}"
        self.table_loads.setItem(row, 0, QTableWidgetItem(l_id))
        self.table_loads.setItem(row, 1, QTableWidgetItem(p_id))
        self.table_loads.setItem(row, 2, QTableWidgetItem(str(self.spn_l_fx.value())))
        self.table_loads.setItem(row, 3, QTableWidgetItem(str(self.spn_l_fy.value())))

    def _setup_supports_tab(self):
        layout = QVBoxLayout(self.tab_supports)
        self.table_supports = QTableWidget(0, 3)
        self.table_supports.setHorizontalHeaderLabels(["ID", "Tại Nút", "Loại Gối"])
        self.table_supports.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        layout.addWidget(self.table_supports)

        form = QHBoxLayout()
        self.cmb_s_point = QComboBox()
        self.cmb_s_type = QComboBox()
        self.cmb_s_type.addItems(["pin", "roller_y", "roller_x"])
        
        btn_add = QPushButton("Thêm Gối")
        btn_add.clicked.connect(self._add_support)
        
        form.addWidget(QLabel("Nút:"))
        form.addWidget(self.cmb_s_point)
        form.addWidget(QLabel("Gối:"))
        form.addWidget(self.cmb_s_type)
        form.addWidget(btn_add)
        layout.addLayout(form)

    def _add_support(self):
        p_id = self.cmb_s_point.currentText()
        s_type = self.cmb_s_type.currentText()
        if not p_id:
            return
        row = self.table_supports.rowCount()
        self.table_supports.insertRow(row)
        s_id = f"S{row+1}"
        self.table_supports.setItem(row, 0, QTableWidgetItem(s_id))
        self.table_supports.setItem(row, 1, QTableWidgetItem(p_id))
        self.table_supports.setItem(row, 2, QTableWidgetItem(s_type))

    def update_combo_boxes(self):
        """Cập nhật danh sách chọn nút trong các tab khác."""
        points = []
        for r in range(self.table_points.rowCount()):
            item = self.table_points.item(r, 0)
            if item:
                points.append(item.text())
                
        for cmb in [self.cmb_m_start, self.cmb_m_end, self.cmb_l_point, self.cmb_s_point]:
            curr = cmb.currentText()
            cmb.clear()
            cmb.addItems(points)
            cmb.setCurrentText(curr)

# -----------------------------------------------------------------------------
# 4. BẢNG HIỂN THỊ KẾT QUẢ TÍNH TOÁN (panels.py)
# -----------------------------------------------------------------------------
class ResultsPanelWidget(QGroupBox):
    """Hiển thị kết quả phản lực liên kết và ứng lực dọc trong các thanh."""

    def __init__(self, parent=None):
        super().__init__("Kết quả Phân tích Tính toán", parent)
        layout = QVBoxLayout(self)
        
        self.tbl_reactions = QTableWidget(0, 3)
        self.tbl_reactions.setHorizontalHeaderLabels(["Nút Gối Tựa", "Phản lực Rx (N)", "Phản lực Ry (N)"])
        self.tbl_reactions.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        
        self.tbl_forces = QTableWidget(0, 3)
        self.tbl_forces.setHorizontalHeaderLabels(["Thanh", "Ứng lực N (N)", "Trạng thái"])
        self.tbl_forces.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        
        layout.addWidget(QLabel("<b>Phản lực liên kết tại các gối tựa:</b>"))
        layout.addWidget(self.tbl_reactions)
        layout.addWidget(QLabel("<b>Ứng lực dọc trong các thanh:</b>"))
        layout.addWidget(self.tbl_forces)

    def display_results(self, reactions: Dict[str, Tuple[float, float]], forces: Dict[str, float]):
        # Phản lực
        self.tbl_reactions.setRowCount(0)
        for p_id, (rx, ry) in reactions.items():
            r = self.tbl_reactions.rowCount()
            self.tbl_reactions.insertRow(r)
            self.tbl_reactions.setItem(r, 0, QTableWidgetItem(p_id))
            self.tbl_reactions.setItem(r, 1, QTableWidgetItem(f"{rx:.2f}"))
            self.tbl_reactions.setItem(r, 2, QTableWidgetItem(f"{ry:.2f}"))

        # Ứng lực
        self.tbl_forces.setRowCount(0)
        for m_id, n_val in forces.items():
            r = self.tbl_forces.rowCount()
            self.tbl_forces.insertRow(r)
            self.tbl_forces.setItem(r, 0, QTableWidgetItem(m_id))
            self.tbl_forces.setItem(r, 1, QTableWidgetItem(f"{n_val:.2f}"))
            
            state_str = "Thanh 0"
            if n_val > 1e-3:
                state_str = "Kéo (+)"
            elif n_val < -1e-3:
                state_str = "Nén (-)"
                
            item = QTableWidgetItem(state_str)
            if "Kéo" in state_str:
                item.setForeground(QBrush(QColor(200, 0, 0)))
            elif "Nén" in state_str:
                item.setForeground(QBrush(QColor(0, 80, 200)))
            self.tbl_forces.setItem(r, 2, item)

# -----------------------------------------------------------------------------
# 5. CỬA SỔ CHÍNH ĐIỀU HÀNH ỨNG DỤNG (main_window.py & controller.py)
# -----------------------------------------------------------------------------
class TrussMainWindow(QMainWindow):
    """Cửa sổ chính của ứng dụng máy tính 2D Truss Solver."""

    def __init__(self):
        super().__init__()
        self.current_lang = "vi"
        self.setWindowTitle(TRANSLATIONS["vi"]["app_title"])
        self.resize(1100, 700)

        # Thanh công cụ & Điều khiển chính
        self._create_toolbar()

        # Layout trung tâm với Splitter
        splitter = QSplitter(Qt.Horizontal)
        self.setCentralWidget(splitter)

        # Trái: Sơ đồ canvas
        canvas_container = QWidget()
        cc_layout = QVBoxLayout(canvas_container)
        self.canvas = TrussCanvas()
        self.btn_back = QPushButton(TRANSLATIONS["vi"]["btn_back_overview"])
        self.btn_back.clicked.connect(self._back_to_overview)
        self.btn_back.hide()
        cc_layout.addWidget(self.canvas)
        cc_layout.addWidget(self.btn_back)
        splitter.addWidget(canvas_container)

        # Phải: Tabs nhập dữ liệu và bảng kết quả
        right_panel = QWidget()
        rp_layout = QVBoxLayout(right_panel)
        
        self.editors = InputEditorsWidget()
        self.editors.table_points.itemChanged.connect(lambda: self.editors.update_combo_boxes())
        self.results_panel = ResultsPanelWidget()
        
        btn_solve = QPushButton(TRANSLATIONS["vi"]["btn_solve"])
        btn_solve.setStyleSheet("font-weight: bold; background-color: #2b78e4; color: white; height: 35px;")
        btn_solve.clicked.connect(self.solve_truss)
        
        rp_layout.addWidget(self.editors)
        rp_layout.addWidget(btn_solve)
        rp_layout.addWidget(self.results_panel)
        splitter.addWidget(right_panel)
        
        splitter.setSizes([600, 500])

        # Thanh trạng thái
        self.status_bar = QStatusBar()
        self.setStatusBar(self.status_bar)
        self.status_bar.showMessage(TRANSLATIONS["vi"]["status_ready"])

        # Phím tắt Esc
        shortcut_esc = QAction(self)
        shortcut_esc.setShortcut(QKeySequence(Qt.Key_Escape))
        shortcut_esc.triggered.connect(self._back_to_overview)
        self.addAction(shortcut_esc)

        # Nạp dữ liệu giàn mẫu ban đầu
        self._load_default_sample()

    def _create_toolbar(self):
        toolbar = QToolBar("Main Toolbar")
        self.addToolBar(toolbar)

        btn_sample = QAction("Nạp Giàn Mẫu", self)
        btn_sample.triggered.connect(self._load_default_sample)
        toolbar.addAction(btn_sample)
        
        toolbar.addSeparator()
        
        lbl_lang = QLabel(" Ngôn ngữ: ")
        toolbar.addWidget(lbl_lang)
        
        cmb_lang = QComboBox()
        cmb_lang.addItems(["Tiếng Việt (VN)", "English (EN)"])
        cmb_lang.currentIndexChanged.connect(self._change_language)
        toolbar.addWidget(cmb_lang)

    def _change_language(self, index: int):
        self.current_lang = "vi" if index == 0 else "en"
        t = TRANSLATIONS[self.current_lang]
        self.setWindowTitle(t["app_title"])
        self.btn_back.setText(t["btn_back_overview"])
        self.status_bar.showMessage(t["status_ready"])

    def _load_default_sample(self):
        """Khởi tạo một hệ giàn tam giác đơn giản mẫu (A, B, C)."""
        # Nút A(0,0), B(4,0), C(2,3)
        self.editors.table_points.setRowCount(0)
        pts = [("P1", "A", "0.0", "0.0"), ("P2", "B", "4.0", "0.0"), ("P3", "C", "2.0", "3.0")]
        for r, (p_id, name, x, y) in enumerate(pts):
            self.editors.table_points.insertRow(r)
            self.editors.table_points.setItem(r, 0, QTableWidgetItem(p_id))
            self.editors.table_points.setItem(r, 1, QTableWidgetItem(name))
            self.editors.table_points.setItem(r, 2, QTableWidgetItem(x))
            self.editors.table_points.setItem(r, 3, QTableWidgetItem(y))
        self.editors.update_combo_boxes()

        # Thanh AB, BC, CA
        self.editors.table_members.setRowCount(0)
        mems = [("M1", "AB", "P1", "P2"), ("M2", "BC", "P2", "P3"), ("M3", "CA", "P3", "P1")]
        for r, (m_id, name, s, e) in enumerate(mems):
            self.editors.table_members.insertRow(r)
            self.editors.table_members.setItem(r, 0, QTableWidgetItem(m_id))
            self.editors.table_members.setItem(r, 1, QTableWidgetItem(name))
            self.editors.table_members.setItem(r, 2, QTableWidgetItem(s))
            self.editors.table_members.setItem(r, 3, QTableWidgetItem(e))

        # Tải trọng P3 (C): Fy = -10,000 N
        self.editors.table_loads.setRowCount(0)
        self.editors.table_loads.insertRow(0)
        self.editors.table_loads.setItem
