"use strict";
/* Truss analysis web client.
 *
 * Modules (plain objects / classes, no build step):
 *   Api         - fetch wrapper for the gateway
 *   Renderer    - layered SVG renderer with wheel zoom, pan, dynamic grid, snapping & CAD picking,
 *                 box selection (window / crossing), smart guides, copy / mirror ghost preview
 *   Editor      - the five input tables
 *   ContextMenu - floating right-click menu
 *   MiniModal   - compact dialog for editing coordinates & loads
 *   App         - state, CRUD mutations, i18n & wiring
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const SUPPORT_KINDS = ["pin", "roller_y", "roller_x"];
const SNAP_STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1];
const MAJOR_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MAX_SNAP_STEP = 1;
const BLANK_TEMPLATE_KEY = "__blank__";
const LOCAL_I18N = {
  vi: {
    "cad.snap": "Lưới",
    "cad.auto": "Tự động (≤ 1)",
    "cad.fit": "Vừa khung",
    "cad.empty_title": "Mặt phẳng ({x}, {y})",
    "cad.add_point": "＋ Thêm nút tại ({x}, {y})",
    "cad.reset_view": "⌖ Đặt lại góc nhìn",
    "cad.back_overview": "← Quay lại toàn cảnh",
    "cad.node_title": "Nút {id} ({x}, {y})",
    "cad.connect_member": "╱ Nối thanh từ nút này...",
    "cad.connect_hint": "Chọn nút hoặc điểm lưới để nối từ {id} (ESC / Chuột phải để hủy)",
    "cad.add_load": "↓ Thêm lực tại nút này...",
    "cad.edit_load": "✎ Sửa lực {id}",
    "cad.del_load": "✕ Xóa lực {id}",
    "cad.support_label": "Liên kết tại nút",
    "cad.del_support": "✕ Xóa liên kết ({id})",
    "cad.edit_point": "✎ Sửa tọa độ nút...",
    "cad.inspect_node": "🔍 Xem phân tích nút",
    "cad.del_node": "🗑 Xóa nút {id}",
    "cad.member_title": "Thanh {id} ({a} – {b})",
    "cad.inspect_member": "🔍 Xem phân tích thanh",
    "cad.material_label": "Vật liệu",
    "cad.del_member": "🗑 Xóa thanh {id}",
    "cad.modal_add_load": "Thêm lực tại nút {id}",
    "cad.modal_edit_load": "Sửa lực {id} (nút {point})",
    "cad.modal_edit_point": "Sửa nút {id}",
    "cad.cancel": "Hủy",
    "cad.save": "Lưu",
    "cad.blank_space": "Mặt phẳng trống (Blank space)",
    "cad.blank_hint": "Chuột phải lên lưới để thêm nút, lực và liên kết",
    "cad.guides": "Gióng",
    "sel.count": "{n} nút · {m} thanh",
    "sel.title": "Đã chọn: {n} nút, {m} thanh",
    "sel.copy": "⧉ Sao chép",
    "sel.mirror_v": "⇋ Đối xứng (trục đứng)",
    "sel.mirror_h": "⇵ Đối xứng (trục ngang)",
    "sel.delete": "🗑 Xóa vùng chọn",
    "sel.clear": "✕ Bỏ chọn",
    "sel.copy_base": "Sao chép: chọn điểm gốc (ESC để hủy)",
    "sel.copy_dest": "Sao chép: chọn điểm đến — Shift+click để đặt nhiều bản (ESC để hủy)",
    "sel.mirror_v_hint": "Đối xứng: click để đặt trục ĐỨNG — tự hút vào mép/tâm cụm (ESC để hủy)",
    "sel.mirror_h_hint": "Đối xứng: click để đặt trục NGANG — tự hút vào mép/tâm cụm (ESC để hủy)",
  },
  en: {
    "cad.snap": "Snap",
    "cad.auto": "Auto (≤ 1)",
    "cad.fit": "Fit",
    "cad.empty_title": "Canvas ({x}, {y})",
    "cad.add_point": "＋ Add node at ({x}, {y})",
    "cad.reset_view": "⌖ Reset view",
    "cad.back_overview": "← Back to overview",
    "cad.node_title": "Node {id} ({x}, {y})",
    "cad.connect_member": "╱ Connect member from here...",
    "cad.connect_hint": "Click a node or grid point to connect from {id} (ESC / Right-click to cancel)",
    "cad.add_load": "↓ Add load at node...",
    "cad.edit_load": "✎ Edit load {id}",
    "cad.del_load": "✕ Delete load {id}",
    "cad.support_label": "Support",
    "cad.del_support": "✕ Remove support ({id})",
    "cad.edit_point": "✎ Edit coordinates...",
    "cad.inspect_node": "🔍 Inspect joint",
    "cad.del_node": "🗑 Delete node {id}",
    "cad.member_title": "Member {id} ({a} – {b})",
    "cad.inspect_member": "🔍 Inspect member",
    "cad.material_label": "Material",
    "cad.del_member": "🗑 Delete member {id}",
    "cad.modal_add_load": "Add load at {id}",
    "cad.modal_edit_load": "Edit load {id} ({point})",
    "cad.modal_edit_point": "Edit node {id}",
    "cad.cancel": "Cancel",
    "cad.save": "Save",
    "cad.blank_space": "Blank space",
    "cad.blank_hint": "Right-click on the grid to add nodes, loads, and supports",
    "cad.guides": "Guides",
    "sel.count": "{n} nodes · {m} members",
    "sel.title": "Selected: {n} nodes, {m} members",
    "sel.copy": "⧉ Copy",
    "sel.mirror_v": "⇋ Mirror (vertical axis)",
    "sel.mirror_h": "⇵ Mirror (horizontal axis)",
    "sel.delete": "🗑 Delete selection",
    "sel.clear": "✕ Clear",
    "sel.copy_base": "Copy: pick a base point (ESC to cancel)",
    "sel.copy_dest": "Copy: pick destination — Shift+click to place several copies (ESC to cancel)",
    "sel.mirror_v_hint": "Mirror: click to place the VERTICAL axis — snaps to cluster edges/centre (ESC to cancel)",
    "sel.mirror_h_hint": "Mirror: click to place the HORIZONTAL axis — snaps to cluster edges/centre (ESC to cancel)",
  },
};

/* ---------------------------------------------------------------- Helpers */
function stepDecimals(step) {
  const s = String(step);
  const idx = s.indexOf(".");
  return idx === -1 ? 0 : s.length - idx - 1;
}

function snapValue(v, step) {
  const rounded = Number((Math.round(v / step) * step).toFixed(stepDecimals(step)));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function fmtNum(v, decimals = 2) {
  const n = Number(v.toFixed(decimals));
  return String(Object.is(n, -0) ? 0 : n);
}

function cleanNum(v) {
  const n = Number(Number(v).toFixed(6));
  return Object.is(n, -0) ? 0 : n;
}

/* Liang–Barsky: does segment (x1,y1)-(x2,y2) touch rectangle [rx0,rx1]x[ry0,ry1]? */
function segHitsRect(x1, y1, x2, y2, rx0, ry0, rx1, ry1) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - rx0, rx1 - x1, y1 - ry0, ry1 - y1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return true;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function svgEl(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

/* -------------------------------------------------------------------- Api */
const Api = {
  async request(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || res.statusText);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get: (url) => Api.request("GET", url),
  post: (url, body) => Api.request("POST", url, body),
  put: (url, body) => Api.request("PUT", url, body),
};

/* --------------------------------------------------------------- Renderer */
class Renderer {
  fitBounds() {
    if (!this.scene) return;
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    this.lastW = W;
    this.lastH = H;

    const overview = this.scene.mode === "overview";
    const hasPoints = (this.truss?.points?.length || 0) > 0;
    let [xmin, ymin, xmax, ymax] =
      overview && !hasPoints ? [-1, -1, 10, 6] : (this.scene.bounds || [-1, -1, 10, 6]);

    let spanX = xmax - xmin;
    let spanY = ymax - ymin;
    if (spanX < 1e-3 && spanY < 1e-3) {
      xmin -= 5; xmax += 5;
      ymin -= 3; ymax += 3;
      spanX = 10; spanY = 6;
    } else if (spanX < 1e-3) {
      const half = Math.max(2, spanY * 0.35);
      xmin -= half; xmax += half;
      spanX = xmax - xmin;
    } else if (spanY < 1e-3) {
      const half = Math.max(2, spanX * 0.35);
      ymin -= half; ymax += half;
      spanY = ymax - ymin;
    }

    const padX = overview ? 95 : 150;
    const padY = overview ? 70 : 80;
    this.scale = Math.max(1e-6, Math.min((W - 2 * padX) / spanX, (H - 2 * padY) / spanY));
    this.baseScale = this.scale;
    this.tx = W / 2 - ((xmin + xmax) / 2) * this.scale;
    this.ty = H / 2 + ((ymin + ymax) / 2) * this.scale;
    this.hasCamera = true;
    this.notifyZoom();
    this.scheduleDraw(true, true);
  }
  constructor(svg, callbacks) {
    this.svg = svg;
    this.cb = callbacks;
    this.scene = null;
    this.truss = null;

    // Camera state: screenX = tx + worldX * scale, screenY = ty - worldY * scale
    this.scale = 50;
    this.baseScale = 50;
    this.tx = 0;
    this.ty = 0;
    this.hasCamera = false;
    this.lastW = 0;
    this.lastH = 0;

    // Snap & interactive CAD state
    this.fixedSnap = null; // null => auto (capped at MAX_SNAP_STEP = 1)
    this.pointer = null;   // { mx, my, wx, wy, snapNodeId }
    this.connectFrom = null;
    this.panState = null;
    this.dragNode = null;
    this.suppressClick = false;

    // Box selection, smart guides, copy/mirror placement
    this.guidesOn = true;
    this.selPoints = new Set();
    this.selMembers = new Set();
    this.boxState = null;   // { x0, y0, x1, y1, moved, shift }
    this.placeMode = null;  // { type: "copy"|"mirror", phase, base, axis, cluster }
    this.spaceDown = false;

    // rAF coalescing flags
    this.dirtyMain = false;
    this.dirtyOverlay = false;
    this.rafId = 0;

    // Persistent SVG layers
    this.gridLayer = svgEl("g", { class: "layer-grid" }, svg);
    this.sceneLayer = svgEl("g", { class: "layer-scene" }, svg);
    this.overlayLayer = svgEl("g", { class: "layer-overlay" }, svg);

    this.bindEvents();
    new ResizeObserver(() => this.handleResize()).observe(svg);
  }

  /* ---- Coordinate conversion ---- */
  sx(x) { return this.tx + x * this.scale; }
  sy(y) { return this.ty - y * this.scale; }
  wx(px) { return (px - this.tx) / this.scale; }
  wy(py) { return (this.ty - py) / this.scale; }
  isOverview() { return !this.scene || this.scene.mode === "overview"; }

  getSnapStep() {
    if (this.fixedSnap !== null) return Math.min(MAX_SNAP_STEP, this.fixedSnap);
    for (const s of SNAP_STEPS) {
      if (s * this.scale >= 22) return s;
    }
    return MAX_SNAP_STEP;
  }

  setSnapStep(val) {
    this.fixedSnap = val === "auto" ? null : Math.min(MAX_SNAP_STEP, Number(val));
    this.scheduleDraw(true, true);
  }

  setTruss(truss) { this.truss = truss; this.pruneSelection(); }

  setGuides(on) { this.guidesOn = !!on; this.pointer = null; this.scheduleDraw(false, true); }

  /* ---- Selection ---- */
  hasSelection() { return this.selPoints.size > 0 || this.selMembers.size > 0; }
  getSelection() { return { points: new Set(this.selPoints), members: new Set(this.selMembers) }; }

  setSelection({ points = [], members = [] }) {
    this.selPoints = new Set(points);
    this.selMembers = new Set(members);
    this.selectionChanged();
  }

  clearSelection() {
    if (!this.hasSelection()) return;
    this.selPoints.clear();
    this.selMembers.clear();
    this.selectionChanged();
  }

  selectAll() {
    this.setSelection({
      points: (this.truss?.points || []).map((p) => p.id),
      members: (this.truss?.members || []).map((m) => m.id),
    });
  }

  toggleSelection(kind, id) {
    const set = kind === "joint" ? this.selPoints : kind === "member" ? this.selMembers : null;
    if (!set) return;
    if (set.has(id)) set.delete(id); else set.add(id);
    this.selectionChanged();
  }

  selectionChanged() {
    this.scheduleDraw(false, true);
    this.cb.onSelectionChange?.(this.getSelection());
  }

  pruneSelection() {
    if (!this.hasSelection()) return;
    const pids = new Set((this.truss?.points || []).map((p) => p.id));
    const mids = new Set((this.truss?.members || []).map((m) => m.id));
    let changed = false;
    for (const id of [...this.selPoints]) if (!pids.has(id)) { this.selPoints.delete(id); changed = true; }
    for (const id of [...this.selMembers]) if (!mids.has(id)) { this.selMembers.delete(id); changed = true; }
    if (changed) this.selectionChanged();
  }

  /* Window (left→right) = fully inside; Crossing (right→left) = touching */
  applyBox(b) {
    const crossing = b.x1 < b.x0;
    const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1);
    const y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
    const inside = (px, py) => px >= x0 && px <= x1 && py >= y0 && py <= y1;

    const pos = new Map();
    const pSel = [];
    for (const p of this.truss?.points || []) {
      if (p.x == null || p.y == null) continue;
      const px = this.sx(p.x), py = this.sy(p.y);
      pos.set(p.id, [px, py]);
      if (inside(px, py)) pSel.push(p.id);
    }
    const mSel = [];
    for (const m of this.truss?.members || []) {
      const a = pos.get(m.start_point), c = pos.get(m.end_point);
      if (!a || !c) continue;
      const ia = inside(a[0], a[1]), ic = inside(c[0], c[1]);
      const hit = crossing
        ? ia || ic || segHitsRect(a[0], a[1], c[0], c[1], x0, y0, x1, y1)
        : ia && ic;
      if (hit) mSel.push(m.id);
    }
    if (!b.shift) { this.selPoints.clear(); this.selMembers.clear(); }
    pSel.forEach((id) => this.selPoints.add(id));
    mSel.forEach((id) => this.selMembers.add(id));
    this.selectionChanged();
  }

  /* ---- Copy / mirror placement ---- */
  startPlace(mode) { this.placeMode = mode; this.pointer = null; this.scheduleDraw(false, true); }
  setPlaceBase(pt) {
    if (!this.placeMode) return;
    this.placeMode.base = pt;
    this.placeMode.phase = "dest";
    this.scheduleDraw(false, true);
  }
  clearPlace() { this.placeMode = null; this.scheduleDraw(false, true); }

  /* ---- Smart guides ---- */
  findGuides(mx, my, exclude = null, tol = 8) {
    let bx = null, by = null;
    const pts = (this.truss?.points || []).filter(
      (p) => p.x != null && p.y != null && !(exclude && exclude.has(p.id))
    );
    for (const p of pts) {
      const dx = Math.abs(mx - this.sx(p.x));
      const dy = Math.abs(my - this.sy(p.y));
      if (dx <= tol && (!bx || dx < bx.d - 1e-9)) bx = { d: dx, val: p.x };
      if (dy <= tol && (!by || dy < by.d - 1e-9)) by = { d: dy, val: p.y };
    }
    const collect = (axis, val) => pts.filter((p) => Math.abs(p[axis] - val) < 1e-6);
    return {
      x: bx ? { val: bx.val, nodes: collect("x", bx.val) } : null,
      y: by ? { val: by.val, nodes: collect("y", by.val) } : null,
    };
  }

  /* Grid snap -> node snap -> smart guides, in one place */
  resolvePoint(mx, my, { exclude = null, nodeSnap = true } = {}) {
    const step = this.getSnapStep();
    const nearPt = nodeSnap && this.isOverview() ? this.findPointAt(mx, my, 14, exclude) : null;
    if (nearPt) return { mx, my, wx: nearPt.x, wy: nearPt.y, snapNodeId: nearPt.id, guides: null };
    let wx = snapValue(this.wx(mx), step);
    let wy = snapValue(this.wy(my), step);
    let guides = null;
    if (this.guidesOn && this.isOverview()) {
      guides = this.findGuides(mx, my, exclude);
      if (guides.x) wx = guides.x.val;
      if (guides.y) wy = guides.y.val;
      if (!guides.x && !guides.y) guides = null;
    }
    return { mx, my, wx, wy, snapNodeId: null, guides };
  }

  setConnectFrom(pointId) {
    this.connectFrom = pointId;
    this.scheduleDraw(false, true);
  }

  show(scene, { fit = false } = {}) {
    const modeChanged = !this.scene || this.scene.mode !== scene.mode;
    this.scene = scene;
    if (fit || !this.hasCamera || modeChanged) {
      this.fitBounds();
    } else {
      this.scheduleDraw(true, true);
    }
  }

  zoomAt(mx, my, factor) {
    const minScale = Math.max(1e-4, this.baseScale * 0.08);
    const maxScale = Math.max(2000, this.baseScale * 40);
    const nextScale = Math.max(minScale, Math.min(maxScale, this.scale * factor));
    if (nextScale === this.scale) return;
    const worldX = this.wx(mx);
    const worldY = this.wy(my);
    this.scale = nextScale;
    this.tx = mx - worldX * this.scale;
    this.ty = my + worldY * this.scale;
    this.notifyZoom();
    if (this.pointer) this.updatePointer(mx, my);
    this.scheduleDraw(true, true);
  }

  zoomBy(factor) {
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    this.zoomAt(W / 2, H / 2, factor);
  }

  notifyZoom() {
    if (this.cb.onZoomChange) {
      this.cb.onZoomChange(Math.round((this.scale / this.baseScale) * 100));
    }
  }

  handleResize() {
    if (!this.scene) return;
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    if (!this.hasCamera || !this.isOverview()) {
      this.fitBounds();
      return;
    }
    if (this.lastW && this.lastH) {
      this.tx += (W - this.lastW) / 2;
      this.ty += (H - this.lastH) / 2;
    }
    this.lastW = W;
    this.lastH = H;
    this.scheduleDraw(true, true);
  }

  /* ---- Hit testing ---- */
  localCoords(e) {
    const r = this.svg.getBoundingClientRect();
    return { mx: e.clientX - r.left, my: e.clientY - r.top };
  }

  findPointAt(mx, my, radius = 14, exclude = null) {
    const pts = this.truss?.points || [];
    let best = null, bestD = radius;
    for (const p of pts) {
      if (p.x == null || p.y == null) continue;
      if (exclude && exclude.has(p.id)) continue;
      const d = Math.hypot(mx - this.sx(p.x), my - this.sy(p.y));
      if (d <= bestD) { bestD = d; best = p; }
    }
    return best;
  }

  findMemberAt(mx, my, tol = 10) {
    const pts = new Map((this.truss?.points || []).map((p) => [p.id, p]));
    let best = null, bestD = tol;
    for (const m of this.truss?.members || []) {
      const a = pts.get(m.start_point), b = pts.get(m.end_point);
      if (!a || !b) continue;
      const d = distToSegment(mx, my, this.sx(a.x), this.sy(a.y), this.sx(b.x), this.sy(b.y));
      if (d <= bestD) { bestD = d; best = m; }
    }
    return best;
  }

  hitTest(mx, my, domTarget) {
    if (!this.isOverview()) return { kind: "non_overview" };
    // 1. Prioritize nodes (DOM or geometric)
    const domHit = domTarget?.closest?.("[data-kind]");
    if (domHit?.dataset.kind === "joint") {
      const p = (this.truss?.points || []).find((pt) => pt.id === domHit.dataset.id);
      if (p) return { kind: "joint", id: p.id, point: p };
    }
    const nearPt = this.findPointAt(mx, my, 14);
    if (nearPt) return { kind: "joint", id: nearPt.id, point: nearPt };

    // 2. Members
    if (domHit?.dataset.kind === "member") {
      const m = (this.truss?.members || []).find((mb) => mb.id === domHit.dataset.id);
      if (m) return { kind: "member", id: m.id, member: m };
    }
    const nearMb = this.findMemberAt(mx, my, 10);
    if (nearMb) return { kind: "member", id: nearMb.id, member: nearMb };

    // 3. Empty plane (grid snap + smart guides)
    const ptr = this.resolvePoint(mx, my, { nodeSnap: false });
    return { kind: "empty", x: ptr.wx, y: ptr.wy };
  }

  updatePointer(mx, my) {
    const step = this.getSnapStep();
    const pm = this.placeMode;
    const ptr = this.resolvePoint(mx, my, { nodeSnap: pm?.type !== "mirror" });

    // Mirror axis magnets: cluster min / centre / max
    if (pm?.type === "mirror" && pm.cluster.points.length) {
      const vertical = pm.axis === "v";
      const vals = pm.cluster.points.map((p) => (vertical ? p.x : p.y));
      const lo = Math.min(...vals), hi = Math.max(...vals);
      for (const c of [lo, hi, (lo + hi) / 2]) {
        const screen = vertical ? this.sx(c) : this.sy(c);
        if (Math.abs(screen - (vertical ? mx : my)) <= 10) {
          if (vertical) ptr.wx = c; else ptr.wy = c;
          ptr.guides = null;
          break;
        }
      }
    }
    this.pointer = ptr;
    this.cb.onPointerMove?.(ptr.wx, ptr.wy, step);
  }

  /* ---- Events ---- */
  bindEvents() {
    const svg = this.svg;

    // Wheel zoom centered on cursor
    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (this.cb.onInteractStart) this.cb.onInteractStart();
      const { mx, my } = this.localCoords(e);
      const factor = Math.exp(-e.deltaY * 0.0014);
      this.zoomAt(mx, my, factor);
    }, { passive: false });

    // Pointer down: pan or node drag
    svg.addEventListener("mousedown", (e) => {
      if (e.button === 2) return; // handled by contextmenu
      if (this.cb.onInteractStart) this.cb.onInteractStart();
      const { mx, my } = this.localCoords(e);

      // Middle click always pans
      if (e.button === 1) {
        e.preventDefault();
        this.panState = { x: mx, y: my, moved: false };
        svg.classList.add("panning");
        return;
      }

      if (e.button !== 0) return;

      // In connect mode, click completes connection
      if (this.connectFrom && this.isOverview()) {
        this.updatePointer(mx, my);
        this.cb.onConnectPick?.(this.connectFrom, this.pointer);
        this.suppressClick = true;
        return;
      }

      // In copy / mirror mode, click picks base point / destination / axis
      if (this.placeMode && this.isOverview()) {
        this.updatePointer(mx, my);
        this.cb.onPlacePick?.(this.pointer, e.shiftKey);
        this.suppressClick = true;
        return;
      }

      // Alt+drag or Space+drag always pans
      if (e.altKey || this.spaceDown) {
        this.panState = { x: mx, y: my, moved: false };
        svg.classList.add("panning");
        return;
      }

      // Node drag (moves whole selection if the node is selected) / box select / pan
      const pt = this.isOverview() ? this.findPointAt(mx, my, 14) : null;
      if (pt) {
        this.dragNode = {
          id: pt.id, startX: mx, startY: my, moved: false,
          ox: pt.x, oy: pt.y, wx: pt.x, wy: pt.y, moving: null,
        };
      } else if (this.isOverview()) {
        this.boxState = { x0: mx, y0: my, x1: mx, y1: my, moved: false, shift: e.shiftKey };
      } else {
        this.panState = { x: mx, y: my, moved: false };
      }
    });

    window.addEventListener("mousemove", (e) => {
      const { mx, my } = this.localCoords(e);

      if (this.panState) {
        const dx = mx - this.panState.x;
        const dy = my - this.panState.y;
        if (!this.panState.moved && Math.hypot(dx, dy) > 3) {
          this.panState.moved = true;
          svg.classList.add("panning");
        }
        if (this.panState.moved) {
          this.tx += dx;
          this.ty += dy;
          this.panState.x = mx;
          this.panState.y = my;
          this.scheduleDraw(true, true);
        }
        return;
      }

      if (this.boxState) {
        const bs = this.boxState;
        bs.x1 = mx; bs.y1 = my;
        if (!bs.moved && Math.hypot(mx - bs.x0, my - bs.y0) > 4) bs.moved = true;
        if (bs.moved) this.scheduleDraw(false, true);
        return;
      }

      if (this.dragNode) {
        const d = this.dragNode;
        if (!d.moved && Math.hypot(mx - d.startX, my - d.startY) > 5) {
          d.moved = true;
          svg.classList.add("dragging-node");
        }
        if (d.moved) {
          const group = this.selPoints.has(d.id) ? new Set(this.selPoints) : new Set([d.id]);
          const step = this.getSnapStep();
          const ptr = this.resolvePoint(mx, my, { exclude: group, nodeSnap: false });
          d.wx = ptr.wx; d.wy = ptr.wy;
          const ddx = d.wx - d.ox, ddy = d.wy - d.oy;
          d.moving = new Map();
          for (const p of this.truss?.points || []) {
            if (group.has(p.id)) d.moving.set(p.id, { x: cleanNum(p.x + ddx), y: cleanNum(p.y + ddy) });
          }
          this.pointer = ptr;
          this.cb.onPointerMove?.(d.wx, d.wy, step);
          this.scheduleDraw(false, true);
        }
        return;
      }

      // Normal hover inside SVG
      const r = svg.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        this.updatePointer(mx, my);
        if (this.isOverview()) this.scheduleDraw(false, true);
      }
    });

    window.addEventListener("mouseup", () => {
      if (this.panState) {
        if (this.panState.moved) this.suppressClick = true;
        this.panState = null;
        svg.classList.remove("panning");
      }
      if (this.boxState) {
        const bs = this.boxState;
        this.boxState = null;
        if (bs.moved) {
          this.suppressClick = true;
          this.applyBox(bs);
        }
        this.scheduleDraw(false, true);
      }
      if (this.dragNode) {
        const drag = this.dragNode;
        this.dragNode = null;
        svg.classList.remove("dragging-node");
        if (drag.moved && drag.moving) {
          this.suppressClick = true;
          this.cb.onNodesMoved?.(drag.moving);
        }
        this.scheduleDraw(false, true);
      }
    });

    svg.addEventListener("mouseleave", () => {
      if (!this.dragNode) {
        this.pointer = null;
        this.scheduleDraw(false, true);
      }
    });

    // Left click: select joint / member
    svg.addEventListener("click", (e) => {
      if (this.suppressClick) { this.suppressClick = false; return; }
      const target = e.target.closest("[data-kind]");
      if (target) {
        // Shift+click toggles membership in the selection instead of opening the inspector
        if (e.shiftKey && this.isOverview()) {
          this.toggleSelection(target.dataset.kind, target.dataset.id);
          return;
        }
        this.cb.onSelect?.(target.dataset.kind, target.dataset.id);
      } else if (this.isOverview() && !e.shiftKey && this.hasSelection()) {
        this.clearSelection();
      }
    });

    // Space = temporary pan tool
    const typing = (t) => /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(t?.tagName || "");
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Space" || e.repeat || typing(e.target)) return;
      this.spaceDown = true;
      svg.classList.add("pan-ready");
      e.preventDefault();
    });
    const releaseSpace = () => { this.spaceDown = false; svg.classList.remove("pan-ready"); };
    window.addEventListener("keyup", (e) => { if (e.code === "Space") releaseSpace(); });
    window.addEventListener("blur", releaseSpace);

    // Double click on empty space resets view
    svg.addEventListener("dblclick", (e) => {
      if (!e.target.closest("[data-kind]")) this.fitBounds();
    });

    // Right click: context menu (or cancel connect mode)
    svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.connectFrom) {
        this.cb.onCancelConnect?.();
        return;
      }
      if (this.placeMode) {
        this.cb.onCancelPlace?.();
        return;
      }
      const { mx, my } = this.localCoords(e);
      const hit = this.hitTest(mx, my, e.target);
      this.cb.onContextMenu?.(hit, e.clientX, e.clientY);
    });
  }

  /* ---- Rendering pipeline ---- */
  scheduleDraw(main = false, overlay = false) {
    if (main) this.dirtyMain = true;
    if (overlay) this.dirtyOverlay = true;
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      if (this.dirtyMain) {
        this.dirtyMain = false;
        this.drawMain();
      }
      if (this.dirtyOverlay) {
        this.dirtyOverlay = false;
        this.drawOverlay();
      }
    });
  }

  drawMain() {
    const svg = this.svg;
    const W = svg.clientWidth || 800;
    const H = svg.clientHeight || 500;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    this.gridLayer.replaceChildren();
    this.sceneLayer.replaceChildren();
    if (!this.scene) return;

    const overview = this.isOverview();
    if (overview) this.drawGrid(W, H);

    const frag = document.createDocumentFragment();
    for (const item of this.scene.items) {
      if (overview && (item.role === "grid" || item.role === "axis" || item.role === "tick")) continue;
      this["draw_" + item.type]?.(item, frag);
    }
    this.sceneLayer.appendChild(frag);
  }

  drawGrid(W, H) {
    const frag = document.createDocumentFragment();
    const xMin = this.wx(0), xMax = this.wx(W);
    const yMin = this.wy(H), yMax = this.wy(0);
    const snapStep = this.getSnapStep();

    // Pick readable major grid spacing
    let majorStep = MAJOR_STEPS[MAJOR_STEPS.length - 1];
    for (const s of MAJOR_STEPS) {
      if (s >= snapStep && s * this.scale >= 60) { majorStep = s; break; }
    }

    // 1. Minor grid (single <path> for performance)
    if (snapStep * this.scale >= 12 && snapStep < majorStep) {
      const d = [];
      const maxLines = 360;
      const sx0 = Math.floor(xMin / snapStep) * snapStep;
      const sy0 = Math.floor(yMin / snapStep) * snapStep;
      for (let x = sx0, n = 0; x <= xMax && n < maxLines; x += snapStep, n++) {
        const px = this.sx(x);
        d.push(`M${px.toFixed(1)},0V${H}`);
      }
      for (let y = sy0, n = 0; y <= yMax && n < maxLines; y += snapStep, n++) {
        const py = this.sy(y);
        d.push(`M0,${py.toFixed(1)}H${W}`);
      }
      if (d.length) svgEl("path", { d: d.join(""), class: "r-grid-minor", "stroke-width": 1 }, frag);
    }

    // 2. Major grid (single <path>)
    const dMajor = [];
    const mx0 = Math.floor(xMin / majorStep) * majorStep;
    const my0 = Math.floor(yMin / majorStep) * majorStep;
    const dec = stepDecimals(majorStep);
    const tickY = Math.max(16, Math.min(H - 42, this.sy(0) + 14));
    const tickX = Math.max(8, Math.min(W - 36, this.sx(0) + 6));

    for (let x = mx0, n = 0; x <= xMax && n < 200; x += majorStep, n++) {
      const val = Number(x.toFixed(dec)) || 0;
      const px = this.sx(val);
      dMajor.push(`M${px.toFixed(1)},0V${H}`);
      if (val !== 0 && px > 24 && px < W - 16) {
        const lbl = svgEl("text", { x: px, y: tickY, "text-anchor": "middle", class: "t-tick" }, frag);
        lbl.textContent = String(val);
      }
    }
    for (let y = my0, n = 0; y <= yMax && n < 200; y += majorStep, n++) {
      const val = Number(y.toFixed(dec)) || 0;
      const py = this.sy(val);
      dMajor.push(`M0,${py.toFixed(1)}H${W}`);
      if (val !== 0 && py > 14 && py < H - 46) {
        const lbl = svgEl("text", { x: tickX, y: py + 4, "text-anchor": "start", class: "t-tick" }, frag);
        lbl.textContent = String(val);
      }
    }
    if (dMajor.length) svgEl("path", { d: dMajor.join(""), class: "r-grid-major", "stroke-width": 1 }, frag);

    // 3. Principal Axes X=0, Y=0
    const ax0 = this.sx(0), ay0 = this.sy(0);
    if (ax0 >= 0 && ax0 <= W) svgEl("line", { x1: ax0, y1: 0, x2: ax0, y2: H, class: "r-axis", "stroke-width": 1.6 }, frag);
    if (ay0 >= 0 && ay0 <= H) svgEl("line", { x1: 0, y1: ay0, x2: W, y2: ay0, class: "r-axis", "stroke-width": 1.6 }, frag);
    if (ax0 > 8 && ax0 < W - 16 && ay0 > 14 && ay0 < H - 44) {
      const o = svgEl("text", { x: ax0 + 6, y: ay0 + 14, class: "t-tick" }, frag);
      o.textContent = "0";
    }

    this.gridLayer.appendChild(frag);
  }

  drawGuides(frag, guides, ptr) {
    if (!guides) return;
    const px = this.sx(ptr.wx), py = this.sy(ptr.wy);
    if (guides.x) {
      const gx = this.sx(guides.x.val);
      const ys = guides.x.nodes.map((n) => this.sy(n.y)).concat(py);
      svgEl("line", { x1: gx, y1: Math.min(...ys) - 26, x2: gx, y2: Math.max(...ys) + 26, class: "r-guide" }, frag);
      for (const n of guides.x.nodes) svgEl("circle", { cx: gx, cy: this.sy(n.y), r: 5, class: "r-guide-dot" }, frag);
    }
    if (guides.y) {
      const gy = this.sy(guides.y.val);
      const xs = guides.y.nodes.map((n) => this.sx(n.x)).concat(px);
      svgEl("line", { x1: Math.min(...xs) - 26, y1: gy, x2: Math.max(...xs) + 26, y2: gy, class: "r-guide" }, frag);
      for (const n of guides.y.nodes) svgEl("circle", { cx: this.sx(n.x), cy: gy, r: 5, class: "r-guide-dot" }, frag);
    }
  }

  drawPlaceGhost(frag, W, H) {
    const pm = this.placeMode, ptr = this.pointer;
    if (!pm || !ptr) return;
    const px = this.sx(ptr.wx), py = this.sy(ptr.wy);
    let tf = null;

    if (pm.type === "copy") {
      if (pm.phase === "dest" && pm.base) {
        const dx = ptr.wx - pm.base.x, dy = ptr.wy - pm.base.y;
        tf = (x, y) => [x + dx, y + dy];
        svgEl("line", {
          x1: this.sx(pm.base.x), y1: this.sy(pm.base.y), x2: px, y2: py, class: "r-preview-line",
        }, frag);
        svgEl("circle", { cx: this.sx(pm.base.x), cy: this.sy(pm.base.y), r: 5, class: "r-snap-ring" }, frag);
      }
    } else if (pm.axis === "v") {
      const c = ptr.wx, gx = this.sx(c);
      svgEl("line", { x1: gx, y1: 0, x2: gx, y2: H, class: "r-mirror-axis" }, frag);
      tf = (x, y) => [2 * c - x, y];
    } else {
      const c = ptr.wy, gy = this.sy(c);
      svgEl("line", { x1: 0, y1: gy, x2: W, y2: gy, class: "r-mirror-axis" }, frag);
      tf = (x, y) => [x, 2 * c - y];
    }
    if (!tf) return;

    const map = new Map(pm.cluster.points.map((p) => [p.id, tf(p.x, p.y)]));
    for (const m of pm.cluster.members) {
      const a = map.get(m.start_point), b = map.get(m.end_point);
      if (!a || !b) continue;
      svgEl("line", {
        x1: this.sx(a[0]), y1: this.sy(a[1]), x2: this.sx(b[0]), y2: this.sy(b[1]), class: "r-ghost-member",
      }, frag);
    }
    for (const [, q] of map) svgEl("circle", { cx: this.sx(q[0]), cy: this.sy(q[1]), r: 5, class: "r-ghost-node" }, frag);
  }

  drawOverlay() {
    this.overlayLayer.replaceChildren();
    if (!this.isOverview()) return;

    const frag = document.createDocumentFragment();
    const pts = this.truss?.points || [];
    const members = this.truss?.members || [];
    const ptMap = new Map(pts.map((p) => [p.id, p]));
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;

    // 1. Selection highlight
    for (const m of members) {
      if (!this.selMembers.has(m.id)) continue;
      const a = ptMap.get(m.start_point), b = ptMap.get(m.end_point);
      if (!a || !b) continue;
      svgEl("line", { x1: this.sx(a.x), y1: this.sy(a.y), x2: this.sx(b.x), y2: this.sy(b.y), class: "r-sel-member" }, frag);
    }
    for (const id of this.selPoints) {
      const p = ptMap.get(id);
      if (p) svgEl("circle", { cx: this.sx(p.x), cy: this.sy(p.y), r: 10, class: "r-sel-node" }, frag);
    }

    // 2. Node / group drag preview (+ smart guides)
    const moving = this.dragNode?.moved ? this.dragNode.moving : null;
    if (moving) {
      const pos = (id) => moving.get(id) || ptMap.get(id);
      for (const m of members) {
        if (!moving.has(m.start_point) && !moving.has(m.end_point)) continue;
        const a = pos(m.start_point), b = pos(m.end_point);
        if (!a || !b) continue;
        svgEl("line", { x1: this.sx(a.x), y1: this.sy(a.y), x2: this.sx(b.x), y2: this.sy(b.y), class: "r-preview-line" }, frag);
      }
      for (const [, q] of moving) svgEl("circle", { cx: this.sx(q.x), cy: this.sy(q.y), r: 7, class: "r-drag-ghost" }, frag);
      if (this.pointer) this.drawGuides(frag, this.pointer.guides, this.pointer);
      this.overlayLayer.appendChild(frag);
      return;
    }

    // 3. Rubber-band selection box: blue/solid = window, green/dashed = crossing
    if (this.boxState?.moved) {
      const b = this.boxState;
      svgEl("rect", {
        x: Math.min(b.x0, b.x1), y: Math.min(b.y0, b.y1),
        width: Math.abs(b.x1 - b.x0), height: Math.abs(b.y1 - b.y0),
        class: b.x1 < b.x0 ? "r-box-cross" : "r-box-window",
      }, frag);
      this.overlayLayer.appendChild(frag);
      return;
    }

    if (!this.pointer) { this.overlayLayer.appendChild(frag); return; }
    const px = this.sx(this.pointer.wx), py = this.sy(this.pointer.wy);

    // 4. Copy / mirror ghost
    if (this.placeMode) this.drawPlaceGhost(frag, W, H);

    // 5. Connect-member rubber-band line
    if (this.connectFrom) {
      const startPt = ptMap.get(this.connectFrom);
      if (startPt) {
        svgEl("line", {
          x1: this.sx(startPt.x), y1: this.sy(startPt.y), x2: px, y2: py, class: "r-preview-line",
        }, frag);
      }
    }

    // 6. Smart guides
    this.drawGuides(frag, this.pointer.guides, this.pointer);

    // 7. Snap indicator
    if (this.pointer.snapNodeId) {
      svgEl("circle", { cx: px, cy: py, r: 10, class: "r-snap-node" }, frag);
    } else {
      svgEl("line", { x1: px - 8, y1: py, x2: px + 8, y2: py, class: "r-snap-cross" }, frag);
      svgEl("line", { x1: px, y1: py - 8, x2: px, y2: py + 8, class: "r-snap-cross" }, frag);
      svgEl("circle", { cx: px, cy: py, r: 4, class: "r-snap-ring" }, frag);
    }

    this.overlayLayer.appendChild(frag);
  }

  /* ---- Scene item renderers ---- */
  mark(node, ref) {
    if (!ref) return node;
    node.dataset.kind = ref.kind;
    node.dataset.id = ref.id;
    return node;
  }

  draw_line(l, parent) {
    const attrs = {
      x1: this.sx(l.x1), y1: this.sy(l.y1), x2: this.sx(l.x2), y2: this.sy(l.y2),
      "stroke-width": l.width, "stroke-linecap": "round", class: "r-" + l.role,
    };
    if (l.dash) attrs["stroke-dasharray"] = "6 5";
    svgEl("line", attrs, parent);
    if (l.ref) {
      this.mark(svgEl("line", { ...attrs, class: "hit", "stroke-width": l.width + 14 }, parent), l.ref);
    }
  }

  draw_polygon(p, parent) {
    const points = p.points.map(([x, y]) => `${this.sx(x)},${this.sy(y)}`).join(" ");
    svgEl("polygon", {
      points, "stroke-width": p.width,
      class: "r-" + p.role + (p.fill ? " filled" : ""),
      fill: p.fill ? "" : "none", "stroke-linejoin": "round",
    }, parent);
  }

  draw_arrow(a, parent) {
    const x1 = this.sx(a.x1), y1 = this.sy(a.y1), x2 = this.sx(a.x2), y2 = this.sy(a.y2);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const head = Math.min(13, len * 0.5), half = head * 0.42;
    const bx = x2 - ux * head, by = y2 - uy * head;
    svgEl("line", {
      x1, y1, x2: bx, y2: by, "stroke-width": a.width,
      "stroke-linecap": "round", class: "r-" + a.role,
    }, parent);
    const role = a.role.replace("force_", "");
    svgEl("polygon", {
      points: `${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`,
      class: "head-" + role, stroke: "none",
    }, parent);
  }

  draw_dot(d, parent) {
    const node = svgEl("circle", {
      cx: this.sx(d.x), cy: this.sy(d.y), r: d.radius,
      class: "r-" + d.role + (d.ref ? " clickable" : ""),
    }, parent);
    this.mark(node, d.ref);
  }

  draw_label(l, parent) {
    const node = svgEl("text", {
      x: this.sx(l.x) + l.dx, y: this.sy(l.y) + l.dy,
      "text-anchor": l.anchor, "font-size": l.size,
      "font-weight": l.bold ? 700 : 400, class: "t-" + l.role,
    }, parent);
    node.textContent = l.text;
  }
}

/* ----------------------------------------------------------------- Editor */
const TABLES = {
  points: { prefix: "P", cols: [["id", "text"], ["name", "text"], ["x", "number"], ["y", "number"]] },
  members: { prefix: "T", cols: [["id", "text"], ["name", "text"], ["start_point", "points"], ["end_point", "points"], ["material", "materials"]] },
  materials: { prefix: "M", cols: [["id", "text"], ["name", "text"], ["A", "number"], ["E", "number"], ["density", "number"]] },
  loads: { prefix: "L", cols: [["id", "text"], ["name", "text"], ["point", "points"], ["Fx", "number"], ["Fy", "number"]] },
  supports: { prefix: "S", cols: [["id", "text"], ["name", "text"], ["point", "points"], ["type", "kinds"]] },
};

class Editor {
  constructor(root, tabs, app) {
    this.root = root;
    this.tabs = tabs;
    this.app = app;
    this.active = "points";
  }

  render() {
    const { app } = this;
    const t = (key, params) => app.t(key, params);

    const tabFrag = document.createDocumentFragment();
    for (const name of Object.keys(TABLES)) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(name === this.active));
      b.textContent = t("tab." + name);
      b.onclick = () => { this.active = name; this.render(); };
      tabFrag.appendChild(b);
    }
    this.tabs.replaceChildren(tabFrag);

    const spec = TABLES[this.active];
    const rows = app.truss[this.active] || (app.truss[this.active] = []);
    const table = document.createElement("table");

    const headRow = table.createTHead().insertRow();
    for (const [key] of spec.cols) {
      const th = document.createElement("th");
      th.textContent = t("col." + key);
      headRow.appendChild(th);
    }
    headRow.appendChild(document.createElement("th"));

    const body = table.createTBody();
    const rowFrag = document.createDocumentFragment();
    rows.forEach((row, index) => {
      const tr = document.createElement("tr");
      for (const [key, type] of spec.cols) {
        const td = document.createElement("td");
        td.appendChild(this.input(row, key, type, index));
        tr.appendChild(td);
      }
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "✕";
      del.title = t("ui.delete");
      del.onclick = () => {
        if (this.active === "points") app.deletePoint(row.id);
        else { rows.splice(index, 1); this.render(); app.modelChanged(); }
      };
      const tdDel = document.createElement("td");
      tdDel.appendChild(del);
      tr.appendChild(tdDel);
      rowFrag.appendChild(tr);
    });
    body.appendChild(rowFrag);

    const add = document.createElement("button");
    add.type = "button";
    add.className = "add";
    add.textContent = t("ui.add_row");
    add.onclick = () => {
      rows.push(app.blankRow(this.active));
      this.render();
      app.modelChanged();
    };
    this.root.replaceChildren(table, add);
  }

  options(type) {
    const truss = this.app.truss;
    if (type === "points") return (truss.points || []).map((p) => [p.id, p.id]);
    if (type === "materials") return (truss.materials || []).map((m) => [m.id, m.id]);
    return SUPPORT_KINDS.map((k) => [k, this.app.t("support." + k)]);
  }

  input(row, key, type, index) {
    let node;
    if (type === "text" || type === "number") {
      node = document.createElement("input");
      node.type = type === "number" ? "number" : "text";
      if (type === "number") node.step = "any";
      node.value = row[key] ?? "";
    } else {
      node = document.createElement("select");
      const opts = this.options(type);
      if (!opts.some(([v]) => v === row[key])) opts.unshift([row[key] ?? "", row[key] || "—"]);
      for (const [value, label] of opts) node.add(new Option(label, value, false, value === row[key]));
    }
    node.setAttribute("aria-label", key + " " + (index + 1));
    node.onchange = () => {
      row[key] = type === "number" ? (node.value === "" ? null : Number(node.value)) : node.value;
      if (key === "id") this.render();
      this.app.modelChanged();
    };
    return node;
  }
}

/* ------------------------------------------------------------ ContextMenu */
const ContextMenu = {
  el: null,
  init(el) {
    this.el = el;
    document.addEventListener("mousedown", (e) => {
      if (!el.hidden && !el.contains(e.target)) this.hide();
    });
    window.addEventListener("resize", () => this.hide());
  },

  hide() { if (this.el) this.el.hidden = true; },

  show(x, y, entries) {
    const frag = document.createDocumentFragment();
    for (const item of entries) {
      if (item.sep) {
        const d = document.createElement("div");
        d.className = "ctx-sep";
        frag.appendChild(d);
      } else if (item.title) {
        const d = document.createElement("div");
        d.className = "ctx-title";
        d.textContent = item.title;
        frag.appendChild(d);
      } else if (item.pills) {
        const row = document.createElement("div");
        row.className = "ctx-row";
        for (const p of item.pills) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ctx-pill" + (p.active ? " active" : "");
          btn.textContent = p.label;
          btn.onclick = () => { this.hide(); p.action(); };
          row.appendChild(btn);
        }
        frag.appendChild(row);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ctx-item" + (item.danger ? " danger" : "");
        const span = document.createElement("span");
        span.textContent = item.label;
        btn.appendChild(span);
        if (item.meta) {
          const meta = document.createElement("span");
          meta.className = "ctx-meta";
          meta.textContent = item.meta;
          btn.appendChild(meta);
        }
        btn.onclick = () => { this.hide(); item.action(); };
        frag.appendChild(btn);
      }
    }

    this.el.replaceChildren(frag);
    this.el.hidden = false;

    // Clamp within viewport
    const pad = 8;
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    const left = Math.max(pad, Math.min(x, window.innerWidth - w - pad));
    const top = Math.max(pad, Math.min(y, window.innerHeight - h - pad));
    this.el.style.left = `${left}px`;
    this.el.style.top = `${top}px`;
  },
};

/* -------------------------------------------------------------- MiniModal */
const MiniModal = {
  open({ title, fields, okLabel, cancelLabel, onSubmit }) {
    const backdrop = document.getElementById("modal-backdrop");
    const form = document.getElementById("mini-modal");
    const titleEl = document.getElementById("modal-title");
    const fieldsEl = document.getElementById("modal-fields");
    const btnOk = document.getElementById("modal-ok");
    const btnCancel = document.getElementById("modal-cancel");

    titleEl.textContent = title;
    btnOk.textContent = okLabel;
    btnCancel.textContent = cancelLabel;

    const inputs = {};
    const frag = document.createDocumentFragment();
    for (const f of fields) {
      const lbl = document.createElement("label");
      lbl.textContent = f.label;
      const inp = document.createElement("input");
      inp.type = f.type || "number";
      if (inp.type === "number") inp.step = "any";
      inp.value = f.value ?? "";
      inp.required = f.required !== false;
      lbl.appendChild(inp);
      frag.appendChild(lbl);
      inputs[f.name] = inp;
    }
    fieldsEl.replaceChildren(frag);
    backdrop.hidden = false;

    const close = () => { backdrop.hidden = true; };
    btnCancel.onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    form.onsubmit = (e) => {
      e.preventDefault();
      const out = {};
      for (const f of fields) {
        const raw = inputs[f.name].value;
        out[f.name] = (f.type || "number") === "number" ? Number(raw || 0) : raw;
      }
      close();
      onSubmit(out);
    };

    const firstInput = Object.values(inputs)[0];
    if (firstInput) { firstInput.focus(); firstInput.select(); }
  },
};

/* -------------------------------------------------------------------- App */
const App = {
  id: null,
  truss: {},
  lang: localStorage.getItem("lang") || "en",
  i18n: {},
  mode: "overview",
  target: null,
  view: null,
  timer: null,
  seq: 0,
  dom: {},

  $(id) { return this.dom[id] || (this.dom[id] = document.getElementById(id)); },

  t(key, params = {}) {
    const fallback = LOCAL_I18N[this.lang.startsWith("vi") ? "vi" : "en"] || LOCAL_I18N.en;
    let text = this.i18n[key] ?? fallback[key] ?? key;
    for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, v);
    return text;
  },

  async init() {
    ContextMenu.init(this.$("ctx-menu"));
    this.renderer = new Renderer(this.$("canvas"), {
      onSelect: (kind, id) => this.select(kind, id),
      onContextMenu: (hit, cx, cy) => this.openContextMenu(hit, cx, cy),
      onInteractStart: () => ContextMenu.hide(),
      onZoomChange: (pct) => { this.$("hud-zoom").textContent = `${pct}%`; },
      onPointerMove: (wx, wy, step) => {
        const d = Math.max(2, stepDecimals(step));
        this.$("hud-coords").textContent = `X: ${wx.toFixed(d)}  Y: ${wy.toFixed(d)}`;
      },
      onNodesMoved: (moving) => this.updatePoints(moving),
      onSelectionChange: () => this.updateSelBar(),
      onPlacePick: (ptr, shift) => this.handlePlacePick(ptr, shift),
      onCancelPlace: () => this.cancelPlace(),
      onConnectPick: (fromId, ptr) => this.finishConnect(fromId, ptr),
      onCancelConnect: () => this.cancelConnect(),
    });
    this.editor = new Editor(this.$("editor-body"), this.$("tabs"), this);

    const languages = await Api.get("/api/languages");
    const select = this.$("language");
    for (const [code, name] of Object.entries(languages)) {
      select.add(new Option(name, code, false, code === this.lang));
    }
    select.onchange = async () => {
      this.lang = select.value;
      localStorage.setItem("lang", this.lang);
      await this.loadI18n();
      this.refreshAll();
    };

    // Toolbar & HUD bindings
    this.$("btn-back").onclick = () => this.back();
    this.$("btn-load-template").onclick = () => this.loadTemplate(this.$("template").value);
    this.$("btn-save").onclick = () => this.saveFile();
    this.$("btn-open").onclick = () => this.$("file-input").click();
    this.$("file-input").onchange = (e) => this.openFile(e.target.files[0]);

    this.$("btn-zoom-in").onclick = () => this.renderer.zoomBy(1.25);
    this.$("btn-zoom-out").onclick = () => this.renderer.zoomBy(0.8);
    this.$("btn-zoom-fit").onclick = () => this.renderer.fitBounds();
    this.$("snap-step").onchange = (e) => this.renderer.setSnapStep(e.target.value);
    this.$("chk-guides").onchange = (e) => this.renderer.setGuides(e.target.checked);

    document.addEventListener("keydown", (e) => {
      const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || "");
      const modalOpen = !this.$("modal-backdrop").hidden;

      if (e.key === "Escape") {
        if (modalOpen) { this.$("modal-backdrop").hidden = true; return; }
        if (!this.$("ctx-menu").hidden) { ContextMenu.hide(); return; }
        if (this.renderer.placeMode) { this.cancelPlace(); return; }
        if (this.renderer.connectFrom) { this.cancelConnect(); return; }
        if (this.renderer.hasSelection()) { this.renderer.clearSelection(); return; }
        if (this.mode !== "overview") this.back();
        return;
      }
      if (typing || modalOpen || this.mode !== "overview") return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if ((e.key === "Delete" || e.key === "Backspace") && this.renderer.hasSelection()) {
        e.preventDefault();
        this.deleteSelection();
      } else if (mod && key === "a") {
        e.preventDefault();
        this.renderer.selectAll();
      } else if (mod && key === "c" && this.renderer.hasSelection()) {
        e.preventDefault();
        this.startCopy();
      }
    });

    await this.loadI18n();
    this.templates = await Api.get("/api/templates");
    this.fillTemplates();
    await this.loadTemplate(this.templates[0].key);
  },

  async loadI18n() {
    this.i18n = await Api.get(`/api/i18n/${this.lang}`);
    document.documentElement.lang = this.lang;
    this.fillStaticTexts();
  },

  fillStaticTexts() {
    const set = (id, key) => { this.$(id).textContent = this.t(key); };
    set("app-title", "app.title");
    set("app-caption", "app.caption");
    set("lbl-language", "ui.language");
    set("lbl-template", "ui.template");
    set("btn-load-template", "ui.load_template");
    set("btn-open", "ui.open");
    set("btn-save", "ui.save");
    set("btn-back", "ui.back");
    set("lbl-snap", "cad.snap");
    set("lbl-guides", "cad.guides");
    set("btn-zoom-fit", "cad.fit");
    this.$("snap-step").options[0].textContent = this.t("cad.auto");
    document.title = this.t("app.title");

    if (this.templates) {
      const keep = this.$("template").value;
      this.fillTemplates();
      this.$("template").value = keep;
    }
    this.$("legend").innerHTML = ["tension", "compression", "zero"]
      .map((s) => `<li><i style="background:var(--${s})"></i>${this.t("ui.legend_" + s)}</li>`)
      .join("");
  },

  fillTemplates() {
    const select = this.$("template");
    select.replaceChildren();
    for (const tpl of this.templates) {
      const label = this.i18n["template." + tpl.key] || tpl.name;
      select.add(new Option(label, tpl.key));
    }
    // Đưa dòng dưới lên trước vòng for nếu muốn "Blank space" nằm trên cùng
    select.add(new Option(this.t("cad.blank_space"), BLANK_TEMPLATE_KEY));
  },

  createBlankTruss() {
    return {
      points: [],
      members: [],
      materials: [{ id: "M1", name: "M1", A: 0.001, E: 200, density: 7850 }],
      loads: [],
      supports: [],
    };
  },

  async loadTemplate(key) {
    this.resetTransient();
    this.mode = "overview";
    this.target = null;

    if (key === BLANK_TEMPLATE_KEY) {
      const blank = this.createBlankTruss();
      try {
        const created = await Api.post("/api/trusses", { truss: blank });
        this.id = created.id;
        this.truss = created.truss;
        this.renderer.setTruss(this.truss);
        this.editor.render();
        await this.fetchView({ fit: true });
      } catch {
        // Fallback nếu backend không chấp nhận giàn 0 nút
        this.id = null;
        this.truss = blank;
        this.renderer.setTruss(this.truss);
        this.editor.render();
        this.renderLocalFallback({ fit: true });
      }
      return;
    }

    const created = await Api.post("/api/trusses", { template: key });
    this.id = created.id;
    this.truss = created.truss;
    this.renderer.setTruss(this.truss);
    this.editor.render();
    await this.fetchView({ fit: true });
  },

  modelChanged(immediate = false) {
    clearTimeout(this.timer);
    const run = async () => {
      try {
        if (!this.id) {
          const created = await Api.post("/api/trusses", { truss: this.truss });
          this.id = created.id;
        } else {
          await Api.put(`/api/trusses/${this.id}`, this.truss);
        }
      } catch (e) {
        if (!this.id) {
          this.renderLocalFallback({ fit: false });
          return;
        }
        this.showError(e);
        return;
      }
      const wasSubView = this.mode !== "overview";
      this.mode = "overview";
      this.target = null;
      await this.fetchView({ fit: wasSubView });
    };
    if (immediate) run();
    else this.timer = setTimeout(run, 350);
  },

  renderLocalFallback({ fit = false } = {}) {
    const pts = this.truss.points || [];
    const ptMap = new Map(pts.map((p) => [p.id, p]));
    const items = [];
    for (const m of this.truss.members || []) {
      const a = ptMap.get(m.start_point), b = ptMap.get(m.end_point);
      if (!a || !b) continue;
      items.push({
        type: "line", x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        width: 3, role: "member", ref: { kind: "member", id: m.id },
      });
    }
    for (const p of pts) {
      items.push({
        type: "dot", x: p.x, y: p.y, radius: 6,
        role: "node", ref: { kind: "joint", id: p.id },
      });
      items.push({
        type: "label", x: p.x, y: p.y, dx: 8, dy: -8, anchor: "start",
        size: 12, bold: true, role: "label_node", text: p.name || p.id,
      });
    }
    this.renderer.show(
      { mode: "overview", title: this.t("cad.blank_space"), bounds: [-1, -1, 10, 6], items },
      { fit }
    );
    this.$("stage-title").textContent = this.t("cad.blank_space");
    this.$("stage-hint").textContent = this.t("cad.blank_hint");
    this.$("btn-back").hidden = true;
    this.$("legend").hidden = true;
    const status = this.$("status");
    status.className = "status";
    status.textContent = this.t("cad.blank_hint");
    this.$("issues").replaceChildren();
    this.$("tables").replaceChildren();
  },
  /* ---- ID & Blank Row helpers ---- */
  nextId(collection) {
    const rows = this.truss[collection] || [];
    const prefix = TABLES[collection].prefix;
    let n = rows.length + 1;
    while (rows.some((r) => r.id === prefix + n)) n++;
    return prefix + n;
  },

  blankRow(name) {
    const id = this.nextId(name);
    const points = this.truss.points || [];
    const first = points.length ? points[0].id : "";
    const mats = this.truss.materials || [];
    switch (name) {
      case "points": return { id, name: id, x: 0, y: 0 };
      case "members": return { id, name: id, start_point: first, end_point: first, material: mats.length ? mats[0].id : "" };
      case "materials": return { id, name: id, A: 0.001, E: 200, density: 7850 };
      case "loads": return { id, name: id, point: first, Fx: 0, Fy: 0 };
      default: return { id, name: id, point: first, type: "pin" };
    }
  },

  ensureMaterial() {
    const mats = this.truss.materials || (this.truss.materials = []);
    if (!mats.length) mats.push(this.blankRow("materials"));
    return mats[0].id;
  },

  /* ---- CAD Model Mutations ---- */
  commitEdit(immediate = true) {
    this.renderer.setTruss(this.truss);
    this.editor.render();
    this.modelChanged(immediate);
  },

  addPoint(x, y) {
    const id = this.nextId("points");
    const pt = { id, name: id, x, y };
    (this.truss.points ||= []).push(pt);
    this.commitEdit(true);
    return pt;
  },

  updatePoint(id, patch) {
    const pt = (this.truss.points || []).find((p) => p.id === id);
    if (!pt) return;
    Object.assign(pt, patch);
    this.commitEdit(true);
  },

  deletePoint(id) {
    this.truss.points = (this.truss.points || []).filter((p) => p.id !== id);
    this.truss.members = (this.truss.members || []).filter((m) => m.start_point !== id && m.end_point !== id);
    this.truss.loads = (this.truss.loads || []).filter((l) => l.point !== id);
    this.truss.supports = (this.truss.supports || []).filter((s) => s.point !== id);
    this.commitEdit(true);
  },

  addMember(startId, endId) {
    if (!startId || !endId || startId === endId) return;
    const members = (this.truss.members ||= []);
    const exists = members.some(
      (m) => (m.start_point === startId && m.end_point === endId) ||
             (m.start_point === endId && m.end_point === startId)
    );
    if (exists) return;
    const id = this.nextId("members");
    members.push({ id, name: id, start_point: startId, end_point: endId, material: this.ensureMaterial() });
    this.commitEdit(true);
  },

  setMemberMaterial(memberId, matId) {
    const m = (this.truss.members || []).find((x) => x.id === memberId);
    if (!m) return;
    m.material = matId;
    this.commitEdit(true);
  },

  deleteMember(memberId) {
    this.truss.members = (this.truss.members || []).filter((m) => m.id !== memberId);
    this.commitEdit(true);
  },

  addLoad(pointId, Fx, Fy) {
    const id = this.nextId("loads");
    (this.truss.loads ||= []).push({ id, name: id, point: pointId, Fx, Fy });
    this.commitEdit(true);
  },

  updateLoad(loadId, patch) {
    const l = (this.truss.loads || []).find((x) => x.id === loadId);
    if (!l) return;
    Object.assign(l, patch);
    this.commitEdit(true);
  },

  deleteLoad(loadId) {
    this.truss.loads = (this.truss.loads || []).filter((l) => l.id !== loadId);
    this.commitEdit(true);
  },

  setSupport(pointId, type) {
    const supports = (this.truss.supports ||= []);
    const existing = supports.find((s) => s.point === pointId);
    if (existing) {
      existing.type = type;
    } else {
      const id = this.nextId("supports");
      supports.push({ id, name: id, point: pointId, type });
    }
    this.commitEdit(true);
  },

  deleteSupportByPoint(pointId) {
    this.truss.supports = (this.truss.supports || []).filter((s) => s.point !== pointId);
    this.commitEdit(true);
  },

  /* ---- Selection, bulk move / delete ---- */
  resetTransient() {
    this.cancelConnect();
    this.cancelPlace();
    this.renderer.clearSelection();
  },

  showBanner(text) {
    const banner = this.$("connect-banner");
    banner.textContent = text;
    banner.hidden = false;
  },

  updatePoints(moving) {
    for (const [id, q] of moving) {
      const pt = (this.truss.points || []).find((p) => p.id === id);
      if (pt) { pt.x = q.x; pt.y = q.y; }
    }
    this.commitEdit(true);
  },

  deleteSelection() {
    const sel = this.renderer.getSelection();
    if (!sel.points.size && !sel.members.size) return;
    const t = this.truss;
    t.members = (t.members || []).filter(
      (m) => !sel.members.has(m.id) && !sel.points.has(m.start_point) && !sel.points.has(m.end_point)
    );
    t.points = (t.points || []).filter((p) => !sel.points.has(p.id));
    t.loads = (t.loads || []).filter((l) => !sel.points.has(l.point));
    t.supports = (t.supports || []).filter((s) => !sel.points.has(s.point));
    this.renderer.clearSelection();
    this.commitEdit(true);
  },

  updateSelBar() {
    const bar = this.$("sel-bar");
    const sel = this.renderer.getSelection();
    const n = sel.points.size, m = sel.members.size;
    if (this.mode !== "overview" || (!n && !m) || this.renderer.placeMode) {
      bar.hidden = true;
      return;
    }
    const frag = document.createDocumentFragment();
    const count = document.createElement("span");
    count.className = "sel-count";
    count.textContent = this.t("sel.count", { n, m });
    frag.appendChild(count);
    const add = (key, action, danger = false) => {
      const b = document.createElement("button");
      b.type = "button";
      if (danger) b.className = "danger";
      b.textContent = this.t(key);
      b.onclick = action;
      frag.appendChild(b);
    };
    add("sel.copy", () => this.startCopy());
    add("sel.mirror_v", () => this.startMirror("v"));
    add("sel.mirror_h", () => this.startMirror("h"));
    add("sel.delete", () => this.deleteSelection(), true);
    add("sel.clear", () => this.renderer.clearSelection());
    bar.replaceChildren(frag);
    bar.hidden = false;
  },

  /* ---- Copy / Mirror a cluster ---- */
  selectionCluster() {
    const sel = this.renderer.getSelection();
    const ptMap = new Map((this.truss.points || []).map((p) => [p.id, p]));
    const members = (this.truss.members || []).filter(
      (m) => sel.members.has(m.id) && ptMap.has(m.start_point) && ptMap.has(m.end_point)
    );
    const ids = new Set([...sel.points].filter((id) => ptMap.has(id)));
    for (const m of members) { ids.add(m.start_point); ids.add(m.end_point); }
    return {
      points: [...ids].map((id) => {
        const p = ptMap.get(id);
        return { id: p.id, x: p.x, y: p.y };
      }),
      members: members.map((m) => ({
        id: m.id, start_point: m.start_point, end_point: m.end_point, material: m.material,
      })),
    };
  },

  startCopy() {
    const cluster = this.selectionCluster();
    if (!cluster.points.length) return;
    this.cancelConnect();
    ContextMenu.hide();
    this.renderer.startPlace({ type: "copy", phase: "base", base: null, axis: null, cluster });
    this.showBanner(this.t("sel.copy_base"));
    this.updateSelBar();
  },

  startMirror(axis) {
    const cluster = this.selectionCluster();
    if (!cluster.points.length) return;
    this.cancelConnect();
    ContextMenu.hide();
    this.renderer.startPlace({ type: "mirror", phase: "dest", base: null, axis, cluster });
    this.showBanner(this.t(axis === "v" ? "sel.mirror_v_hint" : "sel.mirror_h_hint"));
    this.updateSelBar();
  },

  cancelPlace() {
    if (!this.renderer.placeMode) return;
    this.renderer.clearPlace();
    this.$("connect-banner").hidden = true;
    this.updateSelBar();
  },

  handlePlacePick(ptr, shift) {
    const pm = this.renderer.placeMode;
    if (!pm) return;

    if (pm.type === "copy") {
      if (pm.phase === "base") {
        this.renderer.setPlaceBase({ x: ptr.wx, y: ptr.wy });
        this.showBanner(this.t("sel.copy_dest"));
        return;
      }
      const dx = ptr.wx - pm.base.x, dy = ptr.wy - pm.base.y;
      this.placeCluster(pm.cluster, {
        pt: (x, y) => [x + dx, y + dy],
        load: (fx, fy) => [fx, fy],
      });
    } else if (pm.axis === "v") {
      const c = ptr.wx;
      this.placeCluster(pm.cluster, {
        pt: (x, y) => [2 * c - x, y],
        load: (fx, fy) => [-fx, fy],
      });
    } else {
      const c = ptr.wy;
      this.placeCluster(pm.cluster, {
        pt: (x, y) => [x, 2 * c - y],
        load: (fx, fy) => [fx, -fy],
      });
    }
    if (!shift) this.cancelPlace();
  },

  /* Creates the transformed copy. Nodes landing on an existing node are merged
   * (so a mirror about the cluster edge shares the axis nodes); loads and supports
   * are copied only to newly created nodes. */
  placeCluster(cluster, tf) {
    const t = this.truss;
    const pts = (t.points ||= []);
    const eps = 1e-6;
    const idMap = new Map();
    const merged = new Set();

    for (const p of cluster.points) {
      const [x, y] = tf.pt(p.x, p.y).map(cleanNum);
      const hit = pts.find((q) => q.x != null && Math.abs(q.x - x) < eps && Math.abs(q.y - y) < eps);
      if (hit) {
        idMap.set(p.id, hit.id);
        merged.add(p.id);
      } else {
        const id = this.nextId("points");
        pts.push({ id, name: id, x, y });
        idMap.set(p.id, id);
      }
    }

    const members = (t.members ||= []);
    const newMembers = [];
    for (const m of cluster.members) {
      const a = idMap.get(m.start_point), b = idMap.get(m.end_point);
      if (!a || !b || a === b) continue;
      const dup = members.some(
        (x) => (x.start_point === a && x.end_point === b) || (x.start_point === b && x.end_point === a)
      );
      if (dup) continue;
      const id = this.nextId("members");
      members.push({ id, name: id, start_point: a, end_point: b, material: m.material || this.ensureMaterial() });
      newMembers.push(id);
    }

    const supports = (t.supports ||= []);
    const loads = (t.loads ||= []);
    const srcIds = new Set(cluster.points.map((p) => p.id));
    for (const s of [...supports]) {
      if (!srcIds.has(s.point) || merged.has(s.point)) continue;
      const target = idMap.get(s.point);
      if (supports.some((x) => x.point === target)) continue;
      const id = this.nextId("supports");
      supports.push({ id, name: id, point: target, type: s.type });
    }
    for (const l of [...loads]) {
      if (!srcIds.has(l.point) || merged.has(l.point)) continue;
      const [fx, fy] = tf.load(l.Fx ?? 0, l.Fy ?? 0);
      const id = this.nextId("loads");
      loads.push({ id, name: id, point: idMap.get(l.point), Fx: cleanNum(fx), Fy: cleanNum(fy) });
    }

    this.commitEdit(true);
    this.renderer.setSelection({ points: [...new Set(idMap.values())], members: newMembers });
  },

  openSelectionMenu(cx, cy, sel) {
    ContextMenu.show(cx, cy, [
      { title: this.t("sel.title", { n: sel.points.size, m: sel.members.size }) },
      { label: this.t("sel.copy"), meta: "Ctrl+C", action: () => this.startCopy() },
      { label: this.t("sel.mirror_v"), action: () => this.startMirror("v") },
      { label: this.t("sel.mirror_h"), action: () => this.startMirror("h") },
      { sep: true },
      { label: this.t("sel.delete"), meta: "Del", danger: true, action: () => this.deleteSelection() },
      { label: this.t("sel.clear"), meta: "Esc", action: () => this.renderer.clearSelection() },
    ]);
  },

  /* ---- Interactive Connect Member Mode ---- */
  startConnect(pointId) {
    this.renderer.setConnectFrom(pointId);
    const banner = this.$("connect-banner");
    banner.textContent = this.t("cad.connect_hint", { id: pointId });
    banner.hidden = false;
  },

  finishConnect(fromId, ptr) {
    let targetId = ptr.snapNodeId;
    if (!targetId) {
      const existing = (this.truss.points || []).find((p) => p.x === ptr.wx && p.y === ptr.wy);
      targetId = existing ? existing.id : this.addPoint(ptr.wx, ptr.wy).id;
    }
    this.cancelConnect();
    if (targetId && targetId !== fromId) this.addMember(fromId, targetId);
  },

  cancelConnect() {
    this.renderer.setConnectFrom(null);
    this.$("connect-banner").hidden = true;
  },

  /* ---- Right-click Context Menu ---- */
  openContextMenu(hit, cx, cy) {
    if (hit.kind === "non_overview") {
      ContextMenu.show(cx, cy, [
        { label: this.t("cad.back_overview"), action: () => this.back() },
        { label: this.t("cad.reset_view"), action: () => this.renderer.fitBounds() },
      ]);
      return;
    }

    // Right-click on a selected node / member -> bulk actions
    const sel = this.renderer.getSelection();
    const inSel = hit.kind === "joint" ? sel.points.has(hit.id)
      : hit.kind === "member" ? sel.members.has(hit.id) : false;
    if (inSel) {
      this.openSelectionMenu(cx, cy, sel);
      return;
    }

    if (hit.kind === "empty") {
      const sx = fmtNum(hit.x, 3), sy = fmtNum(hit.y, 3);
      ContextMenu.show(cx, cy, [
        { title: this.t("cad.empty_title", { x: sx, y: sy }) },
        { label: this.t("cad.add_point", { x: sx, y: sy }), action: () => this.addPoint(hit.x, hit.y) },
        { sep: true },
        { label: this.t("cad.reset_view"), action: () => this.renderer.fitBounds() },
      ]);
      return;
    }

    if (hit.kind === "joint") {
      const p = hit.point;
      const loads = (this.truss.loads || []).filter((l) => l.point === p.id);
      const support = (this.truss.supports || []).find((s) => s.point === p.id);

      const items = [
        { title: this.t("cad.node_title", { id: p.id, x: fmtNum(p.x, 3), y: fmtNum(p.y, 3) }) },
        { label: this.t("cad.connect_member"), action: () => this.startConnect(p.id) },
        { label: this.t("cad.add_load"), action: () => this.promptLoad(p.id) },
      ];

      if (loads.length) {
        items.push({ sep: true });
        for (const l of loads) {
          const vec = `(${fmtNum(l.Fx, 2)}, ${fmtNum(l.Fy, 2)})`;
          items.push({ label: this.t("cad.edit_load", { id: l.id }), meta: vec, action: () => this.promptLoad(p.id, l) });
          items.push({ label: this.t("cad.del_load", { id: l.id }), danger: true, action: () => this.deleteLoad(l.id) });
        }
      }

      items.push(
        { sep: true },
        { title: this.t("cad.support_label") },
        {
          pills: SUPPORT_KINDS.map((k) => ({
            label: this.t("support." + k),
            active: support?.type === k,
            action: () => this.setSupport(p.id, k),
          })),
        }
      );
      if (support) {
        items.push({ label: this.t("cad.del_support", { id: support.id }), danger: true, action: () => this.deleteSupportByPoint(p.id) });
      }

      items.push(
        { sep: true },
        { label: this.t("cad.edit_point"), action: () => this.promptPoint(p) },
        { label: this.t("cad.inspect_node"), action: () => this.select("joint", p.id) },
        { label: this.t("cad.del_node", { id: p.id }), danger: true, action: () => this.deletePoint(p.id) }
      );

      ContextMenu.show(cx, cy, items);
      return;
    }

    if (hit.kind === "member") {
      const m = hit.member;
      const mats = this.truss.materials || [];
      const items = [
        { title: this.t("cad.member_title", { id: m.id, a: m.start_point, b: m.end_point }) },
        { label: this.t("cad.inspect_member"), action: () => this.select("member", m.id) },
      ];
      if (mats.length > 1) {
        items.push(
          { sep: true },
          { title: this.t("cad.material_label") },
          {
            pills: mats.map((mat) => ({
              label: mat.id,
              active: m.material === mat.id,
              action: () => this.setMemberMaterial(m.id, mat.id),
            })),
          }
        );
      }
      items.push(
        { sep: true },
        { label: this.t("cad.del_member", { id: m.id }), danger: true, action: () => this.deleteMember(m.id) }
      );
      ContextMenu.show(cx, cy, items);
    }
  },

  promptLoad(pointId, existing = null) {
    MiniModal.open({
      title: existing
        ? this.t("cad.modal_edit_load", { id: existing.id, point: pointId })
        : this.t("cad.modal_add_load", { id: pointId }),
      fields: [
        { name: "Fx", label: "Fx", type: "number", value: existing ? existing.Fx : 0 },
        { name: "Fy", label: "Fy", type: "number", value: existing ? existing.Fy : -10 },
      ],
      okLabel: this.t("cad.save"),
      cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ Fx, Fy }) => {
        if (existing) this.updateLoad(existing.id, { Fx, Fy });
        else this.addLoad(pointId, Fx, Fy);
      },
    });
  },

  promptPoint(p) {
    MiniModal.open({
      title: this.t("cad.modal_edit_point", { id: p.id }),
      fields: [
        { name: "name", label: this.t("col.name"), type: "text", value: p.name ?? p.id },
        { name: "x", label: "X", type: "number", value: p.x },
        { name: "y", label: "Y", type: "number", value: p.y },
      ],
      okLabel: this.t("cad.save"),
      cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ name, x, y }) => this.updatePoint(p.id, { name: name || p.id, x, y }),
    });
  },

  /* ---- Selection: one joint OR one member at a time ---- */
  select(kind, id) {
    if (this.mode !== "overview") return;
    this.cancelConnect();
    this.mode = kind;
    this.target = id;
    this.fetchView({ fit: true });
  },

  back() {
    this.mode = "overview";
    this.target = null;
    this.fetchView({ fit: true });
  },

  async fetchView({ fit = false } = {}) {
    const ticket = ++this.seq;
    const qs = new URLSearchParams({ mode: this.mode, lang: this.lang });
    if (this.target) qs.set("target", this.target);
    try {
      const view = await Api.get(`/api/trusses/${this.id}/view?${qs}`);
      if (ticket !== this.seq) return;
      this.view = view;
      this.renderView({ fit });
    } catch (e) {
      if (e.status === 409 || e.status === 404) {
        this.mode = "overview";
        this.target = null;
        return this.fetchView({ fit: true });
      }
      this.showError(e);
    }
  },

  renderView({ fit = false } = {}) {
    const v = this.view;
    this.renderer.setTruss(this.truss);
    this.renderer.show(v.scene, { fit });

    this.$("stage-title").textContent = v.scene.title;
    const name = v.scene.title.replace(/^[^ ]+ /, "");
    this.$("stage-hint").textContent = v.mode === "overview"
      ? this.t("ui.hint_overview")
      : this.t(v.mode === "joint" ? "ui.hint_joint" : "ui.hint_member", { name });

    this.$("btn-back").hidden = v.mode === "overview";
    this.$("legend").hidden = v.status !== "solved";
    this.updateSelBar();

    const status = this.$("status");
    status.className = "status " + v.status;
    status.textContent = v.status_text;

    const issuesFrag = document.createDocumentFragment();
    for (const text of v.issues) {
      const li = document.createElement("li");
      li.textContent = text;
      issuesFrag.appendChild(li);
    }
    this.$("issues").replaceChildren(issuesFrag);

    this.renderTables(v.panels);
  },

  renderTables(panels) {
    const frag = document.createDocumentFragment();
    for (const p of panels) {
      const h = document.createElement("h3");
      h.textContent = p.title;
      const table = document.createElement("table");

      if (p.columns.some((c) => c !== "")) {
        const tr = table.createTHead().insertRow();
        for (const c of p.columns) {
          const th = document.createElement("th");
          th.textContent = c;
          tr.appendChild(th);
        }
      }
      const body = table.createTBody();
      for (const row of p.rows) {
        const tr = body.insertRow();
        for (const cell of row) tr.insertCell().textContent = cell;
      }
      frag.append(h, table);

      if (p.note) {
        const note = document.createElement("div");
        note.className = "note " + (p.note_ok ? "ok" : "bad");
        note.textContent = p.note;
        frag.appendChild(note);
      }
    }
    this.$("tables").replaceChildren(frag);
  },

  showError(e) {
    const status = this.$("status");
    status.className = "status invalid_input";
    status.textContent = `${this.t("ui.error")}: ${e.message}`;
  },

  refreshAll() {
    this.editor.render();
    this.fetchView({ fit: false });
  },

  saveFile() {
    const blob = new Blob([JSON.stringify(this.truss, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), { href: url, download: "truss.json" });
    link.click();
    URL.revokeObjectURL(url);
  },

  async openFile(file) {
    if (!file) return;
    try {
      this.resetTransient();
      const created = await Api.post("/api/trusses", { truss: JSON.parse(await file.text()) });
      this.id = created.id;
      this.truss = created.truss;
      this.renderer.setTruss(this.truss);
      this.mode = "overview";
      this.target = null;
      this.editor.render();
      await this.fetchView({ fit: true });
    } catch (e) {
      this.showError(e);
    }
    this.$("file-input").value = "";
  },
};

App.init().catch((e) => App.showError(e));