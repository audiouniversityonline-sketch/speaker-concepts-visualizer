
// ===== 9. The cost of a bass boost =====
const BB = { vb: 1.5, fb: 54, sens: 82, amp: 25 };
DEMOS.push({
  id: "bass-boost", group: "DSP and specs", title: "DSP",
  more: ["#bb-l", "#bb-p"],
  html: () => `<div class="controls">
      ${slider("bb-g", "Bass boost", 0, 12, .5, 6, "dbs")}
      ${slider("bb-f", "Boost below", 40, 150, 1, 55, "hz")}
      ${slider("bb-l", "Midrange level at 1 m", 70, 100, 1, 80, "db")}
      ${toggles("Protection", [["bb-hp", "Low-cut filter", false], ["bb-lim", "Limiter", false]])}
    </div>
    <div class="readout">${stat("bb-f3", "−3 dB point")}${stat("bb-x", "Peak excursion")}${stat("bb-p", "Peak amp power")}${stat("bb-ge", "Boost applied")}</div>
    <div class="stage two"><div class="card"><h2>Bass response</h2><div class="legend"><span><i style="background:var(--accent)"></i>With the boost</span><span><i class="dash" style="color:#ffffff"></i>No boost</span></div><canvas id="bb-plot"></canvas></div>
    <div class="col"><div class="card"><h2>Cone excursion</h2><canvas id="bb-xc"></canvas></div><div class="card more"><h2>Amplifier power</h2><canvas id="bb-pw"></canvas></div></div></div>`,
  init() { ["bb-hp", "bb-lim"].forEach(id => $(id).onclick = () => { $(id).setAttribute("aria-pressed", on(id) ? "false" : "true"); this.draw(); }); },
  eq(f, g) { const f0 = num("bb-f"); return Math.pow(10, g / (1 * Math.sqrt(1 + Math.pow(f / f0, 4))) / 20); },
  hp(f) { return on("bb-hp") ? 1 / Math.sqrt(1 + Math.pow(BB.fb * 0.8 / f, 4)) : 1; },
  calc(g) {
    const L = num("bb-l"), fs = logSpace(20, 1000, 400), p0 = Math.pow(10, (L - BB.sens) / 10);
    const rows = fs.map(f => { const v = vented(f, D3, BB.vb, BB.fb), e = this.eq(f, g) * this.hp(f); return { f, r: db(cabs(v.g) * e), x: travelFor(f, L, D3.sd, true) * cabs(v.cone) * e, p: p0 * e * e }; });
    return { rows, xmax: Math.max(...rows.map(r => r.x)), pmax: Math.max(...rows.map(r => r.p)) };
  },
  draw() {
    const gset = num("bb-g"); let g = gset, res = this.calc(g);
    if (on("bb-lim")) { while (g > 0 && (res.xmax > D3.xmax || res.pmax > BB.amp)) { g = Math.max(0, g - 0.5); res = this.calc(g); } }
    const base = this.calc(0), over = res.xmax > D3.xmax || res.pmax > BB.amp;
    const f3 = (() => { for (let i = res.rows.length - 1; i >= 0; i--) if (res.rows[i].r < -3) return res.rows[Math.min(i + 1, res.rows.length - 1)].f; return 20; })();
    setStat("bb-f3", Math.round(f3) + " Hz");
    setStat("bb-x", Math.round(res.xmax / D3.xmax * 100) + "% <small>of its limit</small>", res.xmax > D3.xmax ? "bad" : "good");
    setStat("bb-p", fmtW(res.pmax) + " <small>of " + BB.amp + " W</small>", res.pmax > BB.amp ? "bad" : "good");
    if (on("bb-lim") && over) setStat("bb-ge", "0 dB <small>over the limit even with no boost</small>", "bad");
    else setStat("bb-ge", (g > 0 ? "+" : "") + g.toFixed(1) + " dB" + (on("bb-lim") && g < gset ? " <small>reduced by the limiter</small>" : ""));
    const P = prep($("bb-plot")), fr = freqFrame(P, 20, 1000, -30, 12, "Level (dB)", [-30, -20, -10, 0, 10], [20, 30, 50, 100, 200, 300, 500, 1000]);
    fr.clip(); curve(P.c, fr, base.rows.map(r => [r.f, r.r]), COL.ink, 2, [7, 6]); curve(P.c, fr, res.rows.map(r => [r.f, r.r]), COL.accent, 3.2); P.c.restore();
    if (over) pill(P.c, "Over the limit", fr.L + 8, fr.T + 14, COL.warn);
    const X = prep($("bb-xc")), top = Math.max(8, Math.ceil(res.xmax * 1000 / 2) * 2 + 2), xt = []; for (let v = 0; v <= top; v += top > 16 ? 4 : 2) xt.push(v);
    const xr = freqFrame(X, 20, 1000, 0, top, "mm", xt, [20, 50, 100, 200, 500, 1000], v => String(v));
    xr.clip(); hline(X.c, xr, D3.xmax * 1000, COL.pressure, [7, 6], 2); curve(X.c, xr, res.rows.map(r => [r.f, r.x * 1000]), COL.accent, 3); X.c.restore();
    pill(X.c, "Limit", X.w - xr.R - 4, xr.Y(D3.xmax * 1000) - 14, COL.pressure, "right");
    const W = prep($("bb-pw")), ptop = Math.max(40, Math.ceil(res.pmax / 20) * 20 + 10), pt = []; for (let v = 0; v <= ptop; v += ptop > 100 ? 50 : 10) pt.push(v);
    const pr = freqFrame(W, 20, 1000, 0, ptop, "W", pt, [20, 50, 100, 200, 500, 1000], v => String(v));
    pr.clip(); hline(W.c, pr, BB.amp, COL.pressure, [7, 6], 2); curve(W.c, pr, res.rows.map(r => [r.f, r.p]), COL.accent, 3); W.c.restore();
    pill(W.c, "Amp limit", W.w - pr.R - 4, pr.Y(BB.amp) - 14, COL.pressure, "right");
  }
});

// ===== 11. Reading a response spec =====
const SPECSPK = { s3: { name: "3 inch desktop monitor", d: DRV.d3, vb: 1.5, fb: 60 }, s5: { name: "5 inch studio monitor", d: DRV.d5, vb: 8, fb: 52 }, s8: { name: "8 inch studio monitor", d: DRV.d8, vb: 45, fb: 38 } };
DEMOS.push({
  id: "reading-spec", group: "DSP and specs", title: "Frequency response spec",
  more: ["#rs-3"],
  html: () => `<div class="controls">
      ${selectBox("rs-s", "Speaker", Object.entries(SPECSPK).map(([k, v]) => [k, v.name]), "s3")}
      ${slider("rs-t", "Tolerance window", 1, 6, .5, 2, "pm")}
      ${selectBox("rs-q", "Low-frequency extension at", [["3", "−3 dB"], ["6", "−6 dB"], ["10", "−10 dB"]], "10")}
    </div>
    <div class="readout">${stat("rs-spec", "Spec at this tolerance")}${stat("rs-low", "Low-frequency extension")}${stat("rs-3", "−3 dB point")}</div>
    <div class="stage"><div class="card"><h2>Frequency response</h2><div class="legend"><span><i style="background:var(--accent)"></i>Response</span><span><i class="sq" style="background:rgba(0,255,136,.18)"></i>Tolerance window</span><span><i class="dash" style="color:var(--port)"></i>−3, −6 and −10 dB points</span></div><canvas id="rs-plot"></canvas></div></div>`,
  resp(f, flat) {
    const s = SPECSPK[$("rs-s").value], v = db(cabs(vented(f, s.d, s.vb, s.fb).g));
    const lp = -10 * Math.log10(1 + Math.pow(f / 26000, 4)), rip = flat ? 0 : 0.75 * num("rs-t") * Math.sin(TAU * Math.log2(f / 600) / 1.4) / (1 + Math.pow(150 / f, 4)); // ripple grows with the window, so the window sets how flat the speaker is
    return v + lp + rip;
  },
  draw() {
    const fs = logSpace(20, 20000, 900), tol = num("rs-t"), ref = (() => { const a = logSpace(300, 3000, 80); return a.reduce((s, f) => s + this.resp(f, true), 0) / a.length; })();
    const dv = f => this.resp(f) - ref;
    let lo = 1000; for (let f = 1000; f > 15; f /= 1.005) { if (Math.abs(dv(f)) > tol) break; lo = f; }
    let hi = 1000; for (let f = 1000; f < 30000; f *= 1.005) { if (Math.abs(dv(f)) > tol) break; hi = f; }
    const pt = d => { let p = 120; for (let f = 120; f > 10; f /= 1.003) { if (dv(f) < -d) return p; p = f; } return 10; };
    setStat("rs-spec", Math.round(lo) + " Hz – " + (hi >= 20000 ? "20 kHz+" : hi >= 1000 ? (hi / 1000).toFixed(1) + " kHz" : Math.round(hi) + " Hz") + " <small>±" + tol + " dB</small>");
    const q = num("rs-q"); setStat("rs-low", Math.round(pt(q)) + " Hz <small>(−" + q + " dB)</small>");
    setStat("rs-3", Math.round(pt(3)) + " Hz");
    const P = prep($("rs-plot")), fr = freqFrame(P, 20, 20000, -24, 8, "Level (dB)", [-20, -10, 0], [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]);
    fr.clip();
    P.c.fillStyle = "rgba(0,255,136,.13)"; P.c.fillRect(fr.X(lo), fr.Y(tol), fr.X(Math.min(hi, 20000)) - fr.X(lo), fr.Y(-tol) - fr.Y(tol));
    hline(P.c, fr, 0, "#555", [3, 4], 1);
    [3, 6, 10].forEach(d => { const f = pt(d); P.c.strokeStyle = COL.port; P.c.setLineDash([5, 5]); P.c.lineWidth = d === q ? 2.5 : 1.2; P.c.beginPath(); P.c.moveTo(fr.X(f), fr.Y(-d)); P.c.lineTo(fr.X(f), fr.Y(-24)); P.c.stroke(); P.c.setLineDash([]); dot(P.c, fr.X(f), fr.Y(-d), d === q ? 6 : 4, COL.port); });
    curve(P.c, fr, fs.map(f => [f, dv(f)]), COL.accent, 3.2); P.c.restore();
    [3, 6, 10].forEach((d, i) => { const f = pt(d); pill(P.c, "−" + d + " dB at " + Math.round(f) + " Hz", fr.X(f) + 8, fr.Y(-d) + 4 + i * 0, d === q ? COL.port : COL.muted); });
    pill(P.c, "±" + tol + " dB window", fr.X(Math.sqrt(lo * Math.min(hi, 20000))), fr.Y(tol) - 16, COL.accent, "center");
  }
});

// ===== 12. Walls add bass =====
// zs: speaker centre above the desk, ze: ear above the desk, fe: below this the desk is small next to the wavelength and reflects less
const WB = { depth: 0.14, width: 0.1, listen: 1.22, zs: 0.12, ze: 0.4, fe: 140 };
DEMOS.push({
  id: "walls", group: "Placement", title: "SBIR",
  more: ["#wb-port"],
  html: () => `<div class="controls">
      <div class="ctl"><span class="lab">Position</span><div class="btnrow"><button class="btn" data-wb="open" aria-pressed="false">Open space</button><button class="btn" data-wb="wall" aria-pressed="true">Near a wall</button><button class="btn" data-wb="corner" aria-pressed="false">In a corner</button></div></div>
      ${slider("wb-g", "Distance from the wall", 0.15, 4, .05, 0.25, "ft")}
      ${toggles("Speaker", [["wb-rp", "Rear port", true], ["wb-ps", "Boundary EQ", false]])}
      ${toggles("Surface", [["wb-dk", "Desk", false]])}
    </div>
    <div class="readout">${stat("wb-lift", "Change at 50 Hz")}${stat("wb-dip", "Deepest dip")}${stat("wb-port", "Port gap")}${stat("wb-desk", "Desk boost")}</div>
    <div class="stage two"><div class="card"><h2>Top view</h2><canvas id="wb-geo"></canvas></div>
    <div class="card"><h2>Response at the listener</h2><div class="legend"><span><i style="background:var(--accent)"></i><b id="wb-lw" style="font-weight:inherit">With the walls</b></span><span><i style="background:var(--ink)"></i>Speaker alone</span><span id="wb-k" style="display:none"><i class="dash" style="color:#9a9a9a"></i>No boundary EQ</span></div><canvas id="wb-plot"></canvas></div></div>`,
  pos: "wall",
  init() {
    document.querySelectorAll("[data-wb]").forEach(b => b.onclick = () => { this.pos = b.dataset.wb; document.querySelectorAll("[data-wb]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); this.draw(); });
    document.querySelectorAll("[data-wb]").forEach(x => x.setAttribute("aria-pressed", x.dataset.wb === this.pos ? "true" : "false"));
    ["wb-rp", "wb-ps", "wb-dk"].forEach(id => $(id).onclick = () => { $(id).setAttribute("aria-pressed", on(id) ? "false" : "true"); this.draw(); });
  },
  geom() {
    const gap = num("wb-g") * FT, sy = this.pos === "corner" ? gap + WB.width / 2 : 1.5, front = gap + WB.depth;
    const desk = on("wb-dk"), z = WB.zs;
    return { gap, sy, front, desk, cone: [front, sy, z], port: on("wb-rp") ? [gap, sy, z] : [front, sy - 0.03, z], lis: [front + WB.listen, sy, desk ? WB.ze : z] };
  },
  sum(f, walls, noDesk) {
    const g = this.geom(), k = TAU * f / C, back = 1 / (1 + Math.pow(f / 1150, 2)), v = vented(f, D3, 1.5, 70);
    const fe = Math.pow(f / WB.fe, 2), rd = fe / (1 + fe) / (1 + Math.pow(f / 2000, 2));
    const img = (p) => { let list = [[p, 1]]; if (!walls) return list;
      if (this.pos !== "open") list.push([[-p[0], p[1], p[2]], back]);
      if (this.pos === "corner") { list.push([[p[0], -p[1], p[2]], back]); list.push([[-p[0], -p[1], p[2]], back * back]); }
      if (g.desk && !noDesk) list = list.concat(list.map(([q, a]) => [[q[0], q[1], -q[2]], a * rd]));
      return list; };
    let tot = cx(0);
    [[g.cone, v.cone], [g.port, v.port]].forEach(([p, w]) => img(p).forEach(([q, a]) => { const r = Math.hypot(g.lis[0] - q[0], g.lis[1] - q[1], g.lis[2] - q[2]); tot = cadd(tot, cmul(w, cscale(cexp(-k * r), a / r))); }));
    return tot;
  },
  comp(f) {
    if (!on("wb-ps")) return 0; const x = this.pos === "corner" ? 6 : this.pos === "wall" ? 3 : 0, q = 0.8 * (f / 300 - 300 / f);
    return -x / (1 + Math.pow(f / 150, 2)) + (on("wb-dk") ? -3 / (1 + q * q) : 0);
  },
  resp(f, withComp) { return db(cabs(this.sum(f, true)) / cabs(this.sum(f, false))) + (withComp ? this.comp(f) : 0); },
  deskOnly(f) { return db(cabs(this.sum(f, true)) / cabs(this.sum(f, true, true))); },
  alone(f) { return db(cabs(this.sum(f, false)) * WB.listen); },
  draw() {
    const g = this.geom(), fTop = g.desk ? 2000 : 1000, fs = logSpace(20, fTop, 500), walls = this.pos !== "open" || g.desk;
    $("wb-lw").textContent = g.desk ? (this.pos === "open" ? "With the desk" : "With the walls and desk") : "With the walls";
    let bump = -99, fbump = 0; if (g.desk) fs.forEach(f => { if (f >= 100 && f <= 1000) { const v = this.deskOnly(f); if (v > bump) { bump = v; fbump = f; } } });
    $("wb-desk").closest(".stat").style.display = g.desk ? "" : "none";
    setStat("wb-desk", g.desk ? (bump > 0 ? "+" : "") + bump.toFixed(1) + " dB <small>at " + Math.round(fbump) + " Hz</small>" : "No desk", g.desk && bump > 3 ? "bad" : "");
    const lift = this.resp(50, true); setStat("wb-lift", (lift > 0 ? "+" : "") + lift.toFixed(1) + " dB", lift > 4 ? "bad" : "");
    let dmin = 99, fdip = 0; fs.forEach(f => { if (f > 60 && f < 500) { const v = this.resp(f, true); if (v < dmin) { dmin = v; fdip = f; } } });
    setStat("wb-dip", this.pos === "open" ? "None" : dmin.toFixed(1) + " dB <small>at " + Math.round(fdip) + " Hz</small>", dmin < -6 ? "bad" : "");
    setStat("wb-port", this.pos === "open" ? "No wall" : on("wb-rp") ? fmtLen(g.gap) + " <small>(" + (g.gap / IN).toFixed(1) + " in)</small>" : "Front port");
    $("wb-k").style.display = on("wb-ps") && walls ? "" : "none";
    const P = prep($("wb-plot")), fr = freqFrame(P, 20, fTop, -30, 15, "Level (dB)", [-30, -20, -10, 0, 10], g.desk ? [20, 50, 100, 200, 500, 1000, 2000] : [20, 30, 50, 100, 200, 300, 500, 1000]);
    fr.clip(); curve(P.c, fr, fs.map(f => [f, this.alone(f)]), COL.ink, 2);
    if (on("wb-ps") && walls) curve(P.c, fr, fs.map(f => [f, this.alone(f) + this.resp(f, false)]), "#9a9a9a", 2, [7, 6]);
    if (walls) curve(P.c, fr, fs.map(f => [f, this.alone(f) + this.resp(f, true)]), COL.accent, 3.2); P.c.restore();
    if (g.desk && bump > 1) pill(P.c, "Desk reflection boost", fr.X(fbump), fr.T + 14, COL.signal, "center");
    if (this.pos !== "open" && dmin < -3) pill(P.c, "SBIR dip", fr.X(fdip), fr.Y(this.alone(fdip) + dmin) + 22, COL.pressure, "center");
    if (this.pos !== "open") pill(P.c, lift > 0 ? "Extra bass" : "Bass", fr.X(60), fr.Y(this.alone(60) + this.resp(60, true)) - 24, COL.accent, "center");
    else if (!g.desk) pill(P.c, "No walls nearby", fr.L + 10, fr.T + 14, COL.ink);
    // top view
    const Gm = prep($("wb-geo")), c = Gm.c, span = g.lis[0] + 0.2, s = Math.min((Gm.w - 70) / span, (Gm.h - 70) / (this.pos === "corner" ? Math.max(g.sy + 0.45, 0.8) : 0.9));
    const ox = 40, oy = this.pos === "corner" ? Gm.h - 30 : Gm.h / 2, X = x => ox + x * s, Y = y => this.pos === "corner" ? oy - y * s : oy - (y - g.sy) * s;
    c.fillStyle = "#5d5d5d";
    if (this.pos !== "open") c.fillRect(ox - 10, 14, 10, Gm.h - 28);
    if (this.pos === "corner") c.fillRect(ox - 10, oy, Gm.w - ox, 10);
    if (this.pos !== "open") {
      c.fillStyle = COL.muted; c.save(); c.translate(ox - 22, this.pos === "corner" ? 60 : oy - 50); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText("Wall", 0, 0); c.restore();
    }
    c.fillStyle = COL.ink; c.fillRect(X(g.gap), Y(g.sy) - WB.width * s / 2, WB.depth * s, WB.width * s);
    c.fillStyle = COL.accent; c.fillRect(X(g.front) - 4, Y(g.sy) - WB.width * s / 2 + 2, 4, WB.width * s - 4);
    dot(c, X(g.port[0]) + (on("wb-rp") ? -3 : 0), Y(g.port[1]), 5, COL.port);
    arrow(c, X(g.front) + 10, Y(g.sy), X(g.lis[0]) - 18, Y(g.sy), COL.ink, 2.5);
    dot(c, X(g.lis[0]), Y(g.sy), 12, COL.velocity); c.fillStyle = COL.ink; c.textAlign = "center"; c.fillText("You", X(g.lis[0]), Y(g.sy) - 24);
    if (this.pos !== "open") { if (g.gap * s > 34) arrow(c, X(g.gap) - 4, Y(g.sy) - WB.width * s / 2 - 16, ox + 6, Y(g.sy) - WB.width * s / 2 - 16, COL.accent, 2.5); pill(c, "Bass also radiates backward", ox + 8, Y(g.sy) - WB.width * s / 2 - 40, COL.accent); }
    if (on("wb-rp")) pill(c, "Rear port", Math.max(X(g.gap) - 6, ox + 8), Y(g.sy) + WB.width * s / 2 + 22, COL.port);
    if (g.desk) {
      // side view inset: the desk bounce
      const iw = Math.min(260, Gm.w * 0.46), ih = 140, ix = Gm.w - iw - 12, iy = 12;
      c.fillStyle = COL.bg; c.fillRect(ix, iy, iw, ih); c.strokeStyle = "#3a3a3a"; c.lineWidth = 1; c.strokeRect(ix, iy, iw, ih);
      c.fillStyle = COL.muted; c.textAlign = "left"; c.fillText("Side view", ix + 8, iy + 14);
      const dy = iy + ih - 38, sx0 = ix + 26, ex = ix + iw - 26, zsc = (dy - iy - 30) / WB.ze;
      c.fillStyle = "#5d5d5d"; c.fillRect(ix + 8, dy, iw - 16, 6); c.fillStyle = COL.muted; c.textAlign = "right"; c.fillText("Desk", ix + iw - 10, dy - 9); c.textAlign = "left";
      const spy = dy - WB.zs * zsc, eyy = dy - WB.ze * zsc; c.fillStyle = COL.ink; c.fillRect(sx0 - 9, spy - 14, 12, dy - spy + 14 - 2);
      const rx = sx0 + (ex - sx0) * WB.zs / (WB.zs + WB.ze);
      c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(sx0 + 4, spy); c.lineTo(ex - 8, eyy); c.stroke();
      c.strokeStyle = COL.signal; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(sx0 + 4, spy); c.lineTo(rx, dy); c.lineTo(ex - 8, eyy); c.stroke(); c.setLineDash([]);
      dot(c, ex, eyy, 7, COL.velocity); pill(c, "Reflection off the desk", ix + 10, dy + 22, COL.signal);
    }
  }
});

// ---------- router ----------
const nav = $("nav"), mainEl = $("main"); let current = null;
let lastGroup = null;
DEMOS.forEach((d, i) => {
  if (d.group !== lastGroup) { const gdiv = document.createElement("div"); gdiv.className = "grp"; gdiv.textContent = d.group; nav.insertBefore(gdiv, nav.querySelector(".foot")); lastGroup = d.group; }
  const a = document.createElement("a"); a.href = "#" + d.id; a.innerHTML = `<span class="n">${i + 1}</span><span>${d.title}</span>`; a.dataset.id = d.id; nav.insertBefore(a, nav.querySelector(".foot"));
});
// ---------- email gate ----------
// Same links as the Monitoring Visualizer and the Troubleshooting Lab:
//   ?optedin=1    people already on the list and members (Circle page /speaker-visualizer, emails), never gated
//   ?tier=member  available for a members-only page, never gated
//   bare link     cold visitors (YouTube, Circle page /speaker-visualizer-sign-up): the first demo is free,
//                 opening a second one asks for a first name and email
// The gate lives in localStorage, so it is friction for a lead magnet, not access control.
// KIT_FORM_ID is the numeric id from https://app.kit.com/forms/<id>/subscriptions. Blank it and the gate
// still works (remembers locally, lets people in); it just stops posting to Kit.
const KIT_FORM_ID = "10372653"; // Kit form "Speaker Visualizer"
const GATE_KEY = "sv_subscribed";
const SV_Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(""); } })();
const SV_MEMBER = SV_Q.get("tier") === "member", SV_OPTED = SV_Q.get("optedin") === "1";
function gateGet() { try { return localStorage.getItem(GATE_KEY) === "1"; } catch (e) { return false; } }
function gateSet() { try { localStorage.setItem(GATE_KEY, "1"); } catch (e) {} }
let gatePassed = SV_MEMBER || SV_OPTED || gateGet();
if (SV_OPTED) gateSet();
let gateFirstId = null, gatePending = null;
// Kit answers 200 even when it did not save the sign-up, so read the status in the body:
//   "success"      saved
//   "quarantined"  held until the visitor passes Kit's security check, shown at `url`
//   anything else  refused, usually the address
// A network failure or a slow answer must never lock someone out, so those count as "offline" and let them in.
function submitToKit(email, firstName) {
  if (!KIT_FORM_ID) return Promise.resolve({ state: "offline" });
  try {
    const body = new URLSearchParams(); body.set("email_address", String(email).trim());
    if ((firstName || "").trim()) body.set("fields[first_name]", firstName.trim());
    const post = fetch("https://app.kit.com/forms/" + KIT_FORM_ID + "/subscriptions", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" }, body: body.toString() })
      .then(r => r.ok ? r.json() : null)
      .then(j => {
        if (!j) return { state: "offline" };
        if (j.status === "success") return { state: "saved" };
        if (j.status === "quarantined" && isKitUrl(j.url)) return { state: "check", url: j.url };
        return { state: j.errors ? "refused" : "offline" };
      }).catch(() => ({ state: "offline" }));
    return Promise.race([post, new Promise(done => setTimeout(() => done({ state: "offline" }), 8000))]);
  } catch (e) { return Promise.resolve({ state: "offline" }); }
}
function isKitUrl(u) { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)(kit|convertkit)\.com$/.test(x.hostname); } catch (e) { return false; } }
// Kit's security check, shown the way Kit's own form script shows it: its page in a frame, which posts
// ckjs:guard:loaded, ckjs:guard:size and ckjs:guard:confirmed. If none of those arrive, the page failed, so let the visitor in.
let checkStop = null;
function showCheck(url, done) {
  if (checkStop) checkStop();
  const box = gateEl.querySelector(".box"), f = document.createElement("iframe"); f.title = "Kit security check"; f.src = url;
  const stop = () => { clearTimeout(timer); window.removeEventListener("message", hear); f.remove(); gateEl.classList.remove("checking"); box.style.maxWidth = ""; checkStop = null; };
  const hear = e => {
    if (e.source !== f.contentWindow || !isKitUrl(e.origin)) return;
    const d = e.data || {};
    if (d.name === "ckjs:guard:loaded" || d.name === "ckjs:guard:size") clearTimeout(timer);
    if (d.name === "ckjs:guard:size" && d.height > 0) f.style.height = Math.min(Math.max(d.height, 200), 900) + "px";
    if (d.name === "ckjs:guard:size" && d.width > 0) box.style.maxWidth = Math.max(d.width + 50, 440) + "px";
    if (d.name === "ckjs:guard:confirmed") { stop(); done(); }
  };
  const timer = setTimeout(() => { stop(); done(); }, 15000);
  window.addEventListener("message", hear);
  checkStop = stop;
  $("gate-check").appendChild(f); gateEl.classList.add("checking");
}
const gateEl = $("gate");
function openGate() { gateEl.hidden = false; setTimeout(() => $("gate-name").focus(), 30); }
function closeGate() { if (checkStop) checkStop(); gateEl.hidden = true; gatePending = null; }
$("gate-x").onclick = closeGate;
gateEl.addEventListener("click", e => { if (e.target === gateEl) closeGate(); });
gateEl.addEventListener("keydown", e => { if (e.key === "Escape") closeGate(); if (e.key === "Enter" && e.target.matches("input")) $("gate-go").click(); e.stopPropagation(); });
$("gate-go").onclick = () => {
  const n = $("gate-name"), m = $("gate-email"), err = $("gate-err");
  n.classList.remove("bad"); m.classList.remove("bad"); err.textContent = "";
  if (!n.value.trim()) { n.classList.add("bad"); err.textContent = "Please add your first name."; n.focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim())) { m.classList.add("bad"); err.textContent = "Please check your email address."; m.focus(); return; }
  const btn = $("gate-go"), label = btn.textContent;
  if (btn.disabled || checkStop) return;
  const unlock = () => { gateSet(); gatePassed = true; const go = gatePending; closeGate(); if (go) location.hash = go; };
  btn.disabled = true; btn.textContent = "One moment";
  submitToKit(m.value, n.value).then(r => {
    btn.disabled = false; btn.textContent = label;
    if (gateEl.hidden) { if (r.state === "saved") { gateSet(); gatePassed = true; } return; }
    if (r.state === "check") showCheck(r.url, unlock);
    else if (r.state === "refused") { m.classList.add("bad"); err.textContent = "That address wasn't accepted. Please check it."; m.focus(); }
    else unlock();
  });
};
const DESK_ONLY = window.matchMedia("(max-width: 1023px)");
let dqLast = DESK_ONLY.matches;
function show() {
  if (DESK_ONLY.matches) { audioStop(); animStop(); current = null; mainEl.innerHTML = ""; return; }
  const id = (location.hash || "").slice(1), d = DEMOS.find(x => x.id === id) || DEMOS[0];
  if (!gatePassed) {
    if (gateFirstId === null) gateFirstId = d.id;
    else if (d.id !== gateFirstId) {
      const back = current ? current.id : gateFirstId;
      try { history.replaceState(null, "", location.pathname + location.search + "#" + back); } catch (e) {}
      gatePending = d.id; openGate(); return;
    }
  }
  if (current !== d) { audioStop(); animStop(); }
  current = d; loadCols();
  nav.querySelectorAll("a").forEach(a => { if (a.dataset.id === d.id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  mainEl.innerHTML = `<h1>${d.title}</h1>` + d.html();
  (d.more || []).forEach(sel => { const el = mainEl.querySelector(sel); const box = el && el.closest(".stat, .ctl"); if (box) box.classList.add("more"); });
  syncOutputs(mainEl);
  mainEl.querySelectorAll("input[type=range], select").forEach(el => el.addEventListener("input", () => { syncOutputs(mainEl); d.draw(); }));
  if (d.init) d.init();
  d.draw();
  mainEl.scrollTop = 0;
}
function setDetail(v) {
  document.body.classList.toggle("detail", v); const b = $("detail-btn");
  b.setAttribute("aria-pressed", v ? "true" : "false"); b.textContent = v ? "Show fewer details" : "Show all details";
  setTimeout(() => current && current.draw(), 30);
}
$("detail-btn").onclick = () => setDetail(!document.body.classList.contains("detail"));
window.addEventListener("hashchange", show);
function deskCheck() { if (DESK_ONLY.matches !== dqLast) { dqLast = DESK_ONLY.matches; show(); return true; } return false; }
/* Circle can load this page in a narrow frame and widen it without a resize event, so also listen for the media query change and check again on load. */
if (DESK_ONLY.addEventListener) DESK_ONLY.addEventListener("change", deskCheck); else if (DESK_ONLY.addListener) DESK_ONLY.addListener(deskCheck);
window.addEventListener("load", deskCheck);
let rz; window.addEventListener("resize", () => {
  if (deskCheck()) return;
  clearTimeout(rz); rz = setTimeout(() => current && current.draw(), 80);
});
document.addEventListener("keydown", e => {
  if (!current || !gateEl.hidden || e.target.matches("input, select, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), i = DEMOS.indexOf(current);
  if (k === "p") { document.body.classList.toggle("present"); setTimeout(() => current.draw(), 30); }
  else if (k === "d") setDetail(!document.body.classList.contains("detail"));
  else if (k === "f") { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (err) {} }
  else if (k === "escape") { document.body.classList.remove("present"); setTimeout(() => current.draw(), 30); }
  else if (/^[0-9]$/.test(k)) { const n = k === "0" ? 10 : +k; if (DEMOS[n - 1]) location.hash = DEMOS[n - 1].id; }
  else if (k === "arrowright" && !e.target.matches("button")) location.hash = DEMOS[(i + 1) % DEMOS.length].id;
  else if (k === "arrowleft" && !e.target.matches("button")) location.hash = DEMOS[(i - 1 + DEMOS.length) % DEMOS.length].id;
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => current && current.draw());
show();
}
</script>
</body>
</html>
