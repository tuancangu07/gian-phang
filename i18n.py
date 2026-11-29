I18N = {
    "vi": {
        "app.title": "PHÂN TÍCH GIÀN PHẲNG 2D",
        "app.caption": "Mô hình hóa và phân tích kết cấu giàn",
        "ui.language": "Ngôn ngữ", "ui.template": "Mẫu",
        "ui.load_template": "Tải mẫu", "ui.open": "Mở", "ui.save": "Lưu", "ui.back": "Quay lại",
        "ui.delete": "Xóa", "ui.add_row": "＋ Thêm dòng", "ui.error": "Lỗi",
        "ui.hint_overview": "Chuột phải để thêm/sửa, kéo để chọn vùng",
        "ui.hint_joint": "Xem chi tiết nút {name}", "ui.hint_member": "Xem chi tiết thanh {name}",
        "ui.legend_tension": "Kéo", "ui.legend_compression": "Nén", "ui.legend_zero": "Không lực",
        "tab.points": "Nút", "tab.members": "Thanh", "tab.materials": "Vật liệu",
        "tab.loads": "Lực", "tab.supports": "Liên kết",
        "col.id": "ID", "col.name": "Tên", "col.x": "X", "col.y": "Y",
        "col.start_point": "Nút đầu", "col.end_point": "Nút cuối", "col.material": "Vật liệu",
        "col.A": "Diện tích", "col.E": "Mô đun E", "col.density": "Khối lượng riêng",
        "col.point": "Nút", "col.Fx": "Fx", "col.Fy": "Fy", "col.type": "Loại",
        "support.pin": "Khớp", "support.roller_y": "Con lăn đứng", "support.roller_x": "Con lăn ngang",
    },
    "en": {
        "app.title": "2D PLANAR TRUSS ANALYSIS",
        "app.caption": "Model and analyze truss structures",
        "ui.language": "Language", "ui.template": "Template",
        "ui.load_template": "Load template", "ui.open": "Open", "ui.save": "Save", "ui.back": "Back",
        "ui.delete": "Delete", "ui.add_row": "＋ Add row", "ui.error": "Error",
        "ui.hint_overview": "Right-click to edit, drag to select",
        "ui.hint_joint": "Inspect joint {name}", "ui.hint_member": "Inspect member {name}",
        "ui.legend_tension": "Tension", "ui.legend_compression": "Compression", "ui.legend_zero": "Zero",
        "tab.points": "Nodes", "tab.members": "Members", "tab.materials": "Materials",
        "tab.loads": "Loads", "tab.supports": "Supports",
        "col.id": "ID", "col.name": "Name", "col.x": "X", "col.y": "Y",
        "col.start_point": "Start", "col.end_point": "End", "col.material": "Material",
        "col.A": "Area", "col.E": "Modulus", "col.density": "Density",
        "col.point": "Node", "col.Fx": "Fx", "col.Fy": "Fy", "col.type": "Type",
        "support.pin": "Pin", "support.roller_y": "Roller (Y)", "support.roller_x": "Roller (X)",
    },
}


def get_i18n(lang: str) -> dict:
    return I18N.get(lang[:2], I18N["en"])