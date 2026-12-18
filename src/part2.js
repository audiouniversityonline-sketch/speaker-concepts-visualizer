<script>
"use strict";
{
const C = 343, RHO = 1.2, P0 = 20e-6, FT = 0.3048, IN = 0.0254, TAU = 2 * Math.PI;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const COL = {};
function loadCols() { ["--ink","--muted","--line","--accent","--pressure","--low","--velocity","--port","--panel","--bg","--warn","--signal"].forEach(k => COL[k.slice(2)] = css(k)); }
const FONT = '400 15px "Futura PT", Futura, Jost, sans-serif', FONTB = '800 15px "Futura PT", Futura, Jost, sans-serif';
const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- complex numbers as [re, im] ----------
const cx = (re, im) => [re, im || 0];
const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = a => Math.hypot(a[0], a[1]);
const cscale = (a, k) => [a[0] * k, a[1] * k];
const cexp = ph => [Math.cos(ph), Math.sin(ph)];
const cpow = (a, n) => { let r = [1, 0]; for (let i = 0; i < n; i++) r = cmul(r, a); return r; };

// ---------- generic drivers (typical values for each size, not any product) ----------
// fs Hz, qts, vas litres, sd m^2, xmax m (one way, peak)
const DRV = {
  d3:  { name: "3 inch woofer",  fs: 60, qts: 0.40, vas: 1.5, sd: 30e-4,  xmax: 5e-3 },
  d5:  { name: "5 inch woofer",  fs: 55, qts: 0.38, vas: 6,   sd: 85e-4,  xmax: 5e-3 },
  d8:  { name: "8 inch woofer",  fs: 38, qts: 0.36, vas: 35,  sd: 220e-4, xmax: 7e-3 },
  d12: { name: "12 inch woofer", fs: 42, qts: 0.32, vas: 110, sd: 530e-4, xmax: 7e-3 }
};
const SIZES = [
  { id: "phone", name: "Phone speaker", sd: 1.5e-4, xmax: 0.3e-3, dia: 0.6 },
  { id: "s2", name: "2 inch", sd: 13e-4, xmax: 2e-3, dia: 2 },
  { id: "s3", name: "3 inch", sd: 30e-4, xmax: 4e-3, dia: 3 },
  { id: "s5", name: "5 inch", sd: 85e-4, xmax: 5e-3, dia: 5 },
  { id: "s8", name: "8 inch", sd: 220e-4, xmax: 7e-3, dia: 8 },
  { id: "s12", name: "12 inch", sd: 530e-4, xmax: 7e-3, dia: 12 },
  { id: "s15", name: "15 inch", sd: 855e-4, xmax: 8e-3, dia: 15 },
  { id: "s18", name: "18 inch", sd: 1150e-4, xmax: 9e-3, dia: 18 }
];
const QL = 7; // typical box leakage loss

// Sound pressure (Pa rms) <-> level
const splToPa = spl => P0 * Math.pow(10, spl / 20);
const paToSpl = p => 20 * Math.log10(Math.max(p, 1e-12) / P0);
// Peak cone travel (m) for a piston in a large wall (half space) to make this level at 1 m
// full = true: speaker in open air (full space), which needs twice the travel of a speaker in a large wall
function travelFor(f, spl, sd, full) { const w = TAU * f; return (full ? 2 : 1) * Math.SQRT2 * splToPa(spl) * TAU * 1 / (RHO * sd * w * w); }

// Thiele/Small sealed box, normalised: returns { g: total, cone: cone part, x: cone travel relative to free-air static }
function sealed(f, d, vbL) {
  const a = d.vas / vbL, Ts = 1 / (TAU * d.fs), s = cx(0, TAU * f);
  const sTs = cscale(s, Ts), s2 = cmul(sTs, sTs);
  const den = cadd(cadd(s2, cscale(sTs, 1 / d.qts)), cx(1 + a));
  const x = cdiv(cx(1), den), g = cmul(s2, x);
  return { g, cone: g, port: cx(0), x };
}
// Thiele/Small vented box (Small, 1973) with leakage QL
function vented(f, d, vbL, fb) {
  const a = d.vas / vbL, Ts = 1 / (TAU * d.fs), Tb = 1 / (TAU * fb), s = cx(0, TAU * f);
  const s1 = s, s2 = cmul(s, s), s3 = cmul(s2, s), s4 = cmul(s3, s);
  const D = cadd(cadd(cadd(cadd(
    cscale(s4, Tb * Tb * Ts * Ts),
    cscale(s3, Tb * Tb * Ts / d.qts + Tb * Ts * Ts / QL)),
    cscale(s2, (a + 1) * Tb * Tb + Tb * Ts / (QL * d.qts) + Ts * Ts)),
    cscale(s1, Tb / QL + Ts / d.qts)), cx(1));
  const xn = cadd(cadd(cscale(s2, Tb * Tb), cscale(s1, Tb / QL)), cx(1));
  const x = cdiv(xn, D), cone = cmul(cscale(s2, Ts * Ts), x);
  const g = cdiv(cscale(s4, Tb * Tb * Ts * Ts), D);
  return { g, cone, port: csub(g, cone), x };
}
// Passive radiator box: the port swapped for an unpowered cone on a spring.
// fb = tuning (where the driven cone moves least); the radiator's own resonance fp = PR_RATIO * fb.
// Lumped model: driver (Ts, Qts), box compliance (a = Vas/Vb), radiator mass + suspension (fp, Qp).
const PR_RATIO = 0.6, PR_Q = 7;
function passive(f, d, vbL, fb) {
  const a = d.vas / vbL, Ts = 1 / (TAU * d.fs), wb = TAU * fb, wp = wb * PR_RATIO, wm = Math.sqrt(wb * wb - wp * wp), s = cx(0, TAU * f);
  const sT = cscale(s, Ts), Dd = cadd(cadd(cmul(sT, sT), cscale(sT, 1 / d.qts)), cx(1));
  const sm = cscale(s, 1 / wm), Dp = cadd(cadd(cmul(sm, sm), cscale(sm, 1 / PR_Q)), cx(wp * wp / (wm * wm)));
  const r = cdiv(Dp, cadd(Dp, cx(1)));
  const xc = cdiv(cx(1), cadd(Dd, cscale(r, a))), xp = cdiv(cscale(xc, -1), cadd(Dp, cx(1)));
  const k = cmul(sT, sT), cone = cmul(k, xc), port = cmul(k, xp);
  return { g: cadd(cone, port), cone, port, x: xc, fp: fb * PR_RATIO };
}
// F3: lowest frequency where the response is still within 3 dB of the top
function cornerOf(fn, f0, f1, dbDown) {
  const fs = logSpace(f0, f1, 600); let last = f1;
  for (let i = fs.length - 1; i >= 0; i--) { if (db(cabs(fn(fs[i]).g)) < -(dbDown || 3)) return last; last = fs[i]; }
  return f0;
}
// Port length (m) for a tuning, with the usual end correction (one flanged end, one free)
function portLength(fb, vbL, dia) { const Sp = Math.PI * dia * dia / 4, w = TAU * fb; return Sp * C * C / (w * w * vbL / 1000) - 0.732 * dia; }
function portTune(L, vbL, dia) { const Sp = Math.PI * dia * dia / 4; return C / TAU * Math.sqrt(Sp / ((vbL / 1000) * (L + 0.732 * dia))); }

// ---------- drawing helpers ----------
function prep(cv) {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const W = Math.max(1, Math.round(r.width * d)), H = Math.max(1, Math.round(r.height * d));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
  c.font = FONT; c.textBaseline = "middle"; c.lineCap = "round";
  return { c, w: r.width, h: r.height, cv };
}
function fmtHz(f) { return f >= 1000 ? (f / 1000).toFixed(f >= 10000 || Math.round(f) % 1000 === 0 ? 0 : 1) + "k" : String(Math.round(f)); }
function pill(c, text, x, y, color, align) {
  c.font = FONTB; const w = c.measureText(text).width + 14;
  let x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  const cw = c.canvas.width / (c.getTransform().a || 1); x0 = Math.max(4, Math.min(x0, cw - w - 4));
  c.fillStyle = "rgba(17,17,17,.92)"; c.beginPath(); c.roundRect ? c.roundRect(x0, y - 13, w, 26, 3) : c.rect(x0, y - 13, w, 26); c.fill();
  c.fillStyle = color; c.textAlign = "left"; c.fillText(text, x0 + 7, y); c.font = FONT;
}
function freqFrame(g, f0, f1, y0, y1, yLabel, ticks, fticks, yfmt) {
  const { c, w, h } = g; const L = 62, R = 16, T = 14, B = 40;
  const X = f => L + (Math.log10(f / f0) / Math.log10(f1 / f0)) * (w - L - R);
  const Y = v => T + (1 - (v - y0) / (y1 - y0)) * (h - T - B);
  c.strokeStyle = COL.line; c.lineWidth = 1; c.fillStyle = COL.muted;
  const fts = (fticks || [20,30,50,100,200,300,500,1000,2000,3000,5000,10000,20000]).filter(f => f >= f0 && f <= f1);
  c.textAlign = "center";
  fts.forEach(f => { c.beginPath(); c.moveTo(X(f), T); c.lineTo(X(f), h - B); c.stroke(); if (w > 420 || [20,50,100,200,500,1000,2000,5000,10000,20000].includes(f)) c.fillText(fmtHz(f), X(f), h - B + 15); });
  c.textAlign = "right";
  (ticks || []).forEach(v => { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.fillText(yfmt ? yfmt(v) : (v > 0 ? "+" : "") + v, L - 8, Y(v)); });
  if (yLabel) { c.save(); c.translate(14, (T + h - B) / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText(yLabel, 0, 0); c.restore(); }
  c.textAlign = "center"; c.fillText("Frequency (Hz)", (L + w - R) / 2, h - 9);
  return { X, Y, L, R, T, B, w, h, clip() { c.save(); c.beginPath(); c.rect(L, T, w - L - R, h - T - B); c.clip(); } };
}
function curve(c, fr, pts, color, width, dash) {
  c.strokeStyle = color; c.lineWidth = width || 2.5; c.lineJoin = "round"; c.setLineDash(dash || []); c.beginPath();
  let started = false;
  pts.forEach(([f, v]) => { if (!isFinite(v)) { started = false; return; } const x = fr.X(f), y = fr.Y(v); started ? c.lineTo(x, y) : c.moveTo(x, y); started = true; });
  c.stroke(); c.setLineDash([]);
}
function vline(c, fr, f, color, dash) { c.strokeStyle = color; c.lineWidth = 1.5; c.setLineDash(dash || [5, 5]); c.beginPath(); c.moveTo(fr.X(f), fr.T); c.lineTo(fr.X(f), fr.h - fr.B); c.stroke(); c.setLineDash([]); }
function hline(c, fr, v, color, dash, width) { c.strokeStyle = color; c.lineWidth = width || 1.5; c.setLineDash(dash || [6, 6]); c.beginPath(); c.moveTo(fr.L, fr.Y(v)); c.lineTo(fr.w - fr.R, fr.Y(v)); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function logSpace(f0, f1, n) { const out = []; for (let i = 0; i < n; i++) out.push(f0 * Math.pow(f1 / f0, i / (n - 1))); return out; }
const db = x => 20 * Math.log10(Math.max(x, 1e-9));
const clampv = (v, a, b) => Math.max(a, Math.min(b, v));
function arrow(c, x1, y1, x2, y2, col, w) {
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w || 3; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1), s = 11; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - s * Math.cos(a - .4), y2 - s * Math.sin(a - .4)); c.lineTo(x2 - s * Math.cos(a + .4), y2 - s * Math.sin(a + .4)); c.closePath(); c.fill();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
// Side view of a driver facing right: magnet at left, cone flaring to the right. cx,cy = centre of cone base, R = cone radius in px, off = cone displacement px
function driverSide(c, x, y, R, off, opts) {
  opts = opts || {};
  const depth = R * 0.75, mag = R * 0.5;
  c.fillStyle = "#3a3a3a"; rrect(c, x - depth - mag * 0.9, y - mag * 0.55, mag * 0.9, mag * 1.1, 4); c.fill();      // magnet
  c.strokeStyle = "#5a5a5a"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - depth, y - mag * 0.35); c.lineTo(x, y - R * 1.05); c.moveTo(x - depth, y + mag * 0.35); c.lineTo(x, y + R * 1.05); c.stroke(); // basket
  c.strokeStyle = opts.over ? COL.warn : COL.ink; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(x - depth * 0.85 + off, y - R * 0.16); c.lineTo(x + off, y - R * 0.92); c.moveTo(x - depth * 0.85 + off, y + R * 0.16); c.lineTo(x + off, y + R * 0.92); c.stroke(); // cone
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + off, y - R * 0.92); c.quadraticCurveTo(x + off * 0.5 + 6, y - R * 0.99, x, y - R * 1.05); c.moveTo(x + off, y + R * 0.92); c.quadraticCurveTo(x + off * 0.5 + 6, y + R * 0.99, x, y + R * 1.05); c.stroke(); // surround
  c.fillStyle = opts.over ? COL.warn : COL.ink; c.beginPath(); c.ellipse(x - depth * 0.85 + off + 3, y, 5, R * 0.18, 0, 0, TAU); c.fill(); // dust cap
}

// ---------- UI helpers ----------
const $ = id => document.getElementById(id);
const num = id => parseFloat($(id).value);
function slider(id, label, min, max, step, val, fmt) {
  return `<div class="ctl"><label for="${id}">${label} <output id="${id}-o"></output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" data-fmt="${fmt || ""}"></div>`;
}
function selectBox(id, label, opts, val) {
  return `<div class="ctl"><label for="${id}">${label}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${v === val ? " selected" : ""}>${t}</option>`).join("")}</select></div>`;
}
function toggles(label, items) { return `<div class="ctl"><span class="lab">${label}</span><div class="btnrow">${items.map(([id, t, on]) => `<button class="btn" id="${id}" aria-pressed="${on ? "true" : "false"}">${t}</button>`).join("")}</div></div>`; }
function stat(id, k) { return `<div class="stat"><div class="k">${k}</div><div class="v" id="${id}">–</div></div>`; }
const on = id => $(id).getAttribute("aria-pressed") === "true";
function setStat(id, html, cls) { const e = $(id); e.innerHTML = html; e.className = "v" + (cls ? " " + cls : ""); }
const logv = id => Math.pow(10, num(id)); // sliders that move on a log scale store log10 of the value
function fmtOut(v, f) {
  switch (f) {
    case "loghz": { const x = Math.pow(10, v); return (x >= 1000 ? (x / 1000).toFixed(1) + " k" : Math.round(x) + " ") + "Hz"; }
    case "hz": return Math.round(v) + " Hz";
    case "logL": { const x = Math.pow(10, v); return (x < 10 ? x.toFixed(1) : Math.round(x)) + " L (" + (x * 0.0353147).toFixed(x < 3 ? 2 : 1) + " cu ft)"; }
    case "db": return Math.round(v) + " dB";
    case "dbs": return (v > 0 ? "+" : "") + v + " dB";
    case "cm": return v.toFixed(1) + " cm (" + (v / 2.54).toFixed(2) + " in)";
    case "ft": return v.toFixed(1) + " ft (" + (v * FT).toFixed(2) + " m)";
    case "m": return v.toFixed(1) + " m (" + (v / FT).toFixed(1) + " ft)";
    case "pm": return "±" + v + " dB";
    case "n": return String(v);
    default: return String(v);
  }
}
let measureCtx = null;
function syncOutputs(root) {
  root.querySelectorAll("input[type=range]").forEach(r => {
    const o = $(r.id + "-o"); if (!o) return; const v = parseFloat(r.value), f = r.dataset.fmt;
    o.textContent = fmtOut(v, f);
    if (!o.dataset.mw) {
      measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
      const cs = getComputedStyle(o); measureCtx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      const lo = parseFloat(r.min), hi = parseFloat(r.max); let w = 0;
      for (let i = 0; i <= 200; i++) w = Math.max(w, measureCtx.measureText(fmtOut(lo + (hi - lo) * i / 200, f)).width);
      o.style.display = "inline-block"; o.style.minWidth = (w / parseFloat(cs.fontSize) + 0.15).toFixed(2) + "em"; o.dataset.mw = "1";
    }
  });
}
function fmtLen(m) { return m < 0.01 ? (m * 1000).toFixed(m < 0.001 ? 2 : 1) + " mm" : m < 1 ? (m * 100).toFixed(1) + " cm" : m.toFixed(2) + " m"; }
function fmtMM(m) { const mm = m * 1000; return (mm < 0.1 ? mm.toFixed(3) : mm < 10 ? mm.toFixed(2) : mm < 100 ? mm.toFixed(1) : Math.round(mm)) + " mm"; }
function fmtW(w) { return w < 1 ? w.toFixed(2) + " W" : w < 10 ? w.toFixed(1) + " W" : Math.round(w).toLocaleString("en-US") + " W"; }

// ---------- audio ----------
const audio = { ctx: null, nodes: [], gain: null };
function audioCtx() { if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); audio.ctx.resume(); return audio.ctx; }
function audioStop() {
  try { if (audio.gain && audio.ctx) { const t = audio.ctx.currentTime; audio.gain.gain.cancelScheduledValues(t); audio.gain.gain.setValueAtTime(audio.gain.gain.value, t); audio.gain.gain.linearRampToValueAtTime(0, t + 0.08); } } catch (e) {}
  const old = audio.nodes; audio.nodes = []; audio.gain = null;
  setTimeout(() => old.forEach(n => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }), 120);
  document.querySelectorAll("[data-playing]").forEach(b => { b.setAttribute("aria-pressed", "false"); b.removeAttribute("data-playing"); });
}
// Plays a set of sine partials [[freq, amp], ...] with a short fade in, at a safe level
function playTones(parts, level, normSum) {
  try {
    const ctx = audioCtx(); audioStop();
    const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination);
    const sum = normSum || parts.reduce((a, p) => a + p[1], 0) || 1, lv = (level || 0.18) / sum;
    parts.forEach(([f, a]) => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; const pg = ctx.createGain(); pg.gain.value = a * lv; o.connect(pg).connect(g); o.start(); audio.nodes.push(o); });
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.25); audio.gain = g; return true;
  } catch (e) { return false; }
}

// ---------- animation ----------
const anim = { raf: 0, t0: 0, paused: reduceMotion, fn: null };
function animStart(fn) { anim.fn = fn; cancelAnimationFrame(anim.raf); const loop = t => { if (!anim.fn) return; if (!anim.paused && !document.hidden) anim.fn(t / 1000); anim.raf = requestAnimationFrame(loop); }; anim.raf = requestAnimationFrame(loop); }
function animStop() { anim.fn = null; cancelAnimationFrame(anim.raf); }
function animButton() { return `<div class="ctl"><span class="lab">Animation</span><div class="btnrow"><button class="btn" id="anim-btn" aria-pressed="${anim.paused ? "false" : "true"}">${anim.paused ? "Play" : "Pause"}</button></div></div>`; }
function bindAnimButton(redraw) { const b = $("anim-btn"); if (!b) return; b.onclick = () => { anim.paused = !anim.paused; b.textContent = anim.paused ? "Play" : "Pause"; b.setAttribute("aria-pressed", anim.paused ? "false" : "true"); if (anim.paused && redraw) redraw(); }; }
let animTime = 0; // shared clock that only advances while playing
let lastFrame = 0;
function tick(t) { const dt = lastFrame ? Math.min(t - lastFrame, 0.1) : 0; lastFrame = t; animTime += dt; return animTime; }

// Animation speed follows the frequency, slowed down so the eye can follow it: 20 Hz plays at 0.25 cycles a second, 2 kHz at 2.5
function visHz(f) { return 0.25 * Math.sqrt(f / 20); }
function advance(o, hz) { const now = animTime, dt = o.lt === undefined ? 0 : Math.min(Math.max(now - o.lt, 0), 0.1); o.ph = (o.ph || 0) + TAU * hz * dt; o.lt = now; return o.ph; }
function slowStr(f) { const k = f / visHz(f); return "about " + (k < 100 ? Math.round(k / 5) * 5 : Math.round(k / 10) * 10).toLocaleString("en-US") + "×"; }

const DEMOS = [];
