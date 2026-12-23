(window.qaAlerts = [], window.alert = m => { window.qaAlerts.push(String(m)); }, window.qa = {
  pt(cx, cy) { const w = cellToWorld(cx, cy), s = worldToScreen(w.x, w.y), r = canvas.getBoundingClientRect(); return { clientX: Math.round(s.x + r.left), clientY: Math.round(s.y + r.top) }; },
  ev(type, cx, cy, o) { canvas.dispatchEvent(new MouseEvent(type, Object.assign({ bubbles: true, cancelable: true, button: 0, buttons: type === 'mousedown' ? 1 : 0 }, this.pt(cx, cy), o || {}))); },
  move(cx, cy, o) { this.ev('mousemove', cx, cy, o); },
  click(cx, cy, o) { this.move(cx, cy, o); this.ev('mousedown', cx, cy, o); this.ev('mouseup', cx, cy, o); return 1; },
  dbl(cx, cy, o) { this.click(cx, cy, o); this.click(cx, cy, o); this.ev('dblclick', cx, cy, o); return 1; },
  kd(k, el) { (el || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); return 1; },
  ku(k, el) { (el || document.body).dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); return 1; },
  key(k) { this.kd(k); this.ku(k); return 1; },
  poly(pts) { setTool('draw'); pts.forEach(p => this.click(p[0], p[1])); this.click(pts[0][0], pts[0][1]); return state.polygons.length; },
  util(a, b, c) { setTool('utility'); this.click(a[0], a[1]); this.click(b[0], b[1]); this.dbl(c[0], c[1]); return state.utilities.length; },
  texts() { const t = [], f = ctx.fillText; ctx.fillText = function (s) { t.push(String(s)); return f.apply(ctx, arguments); }; drawBorderLabels(); ctx.fillText = f; return t; },
  alphas(fn) { const a = [], s = ctx.stroke, f = ctx.fill; ctx.stroke = function () { a.push(ctx.globalAlpha); return s.apply(ctx, arguments); }; ctx.fill = function () { a.push(ctx.globalAlpha); return f.apply(ctx, arguments); }; try { fn(); } finally { ctx.stroke = s; ctx.fill = f; } return a; },
  notice() { const b = document.getElementById('sb-hidden-notice'); return { shown: getComputedStyle(b).display !== 'none', text: document.getElementById('sb-hidden-text').textContent, btn: document.getElementById('sb-hidden-show').textContent, sel: state.selectedIds.length }; },
  ls() { return JSON.parse(localStorage.getItem('chacara_autosave') || '{}'); }
}, 1)
