
// ===== 6. The port's note =====
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function noteName(f) { const n = Math.round(12 * Math.log2(f / 440) + 69); const cents = Math.round(100 * (12 * Math.log2(f / 440) + 69 - n)); return NOTES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1) + (Math.abs(cents) > 4 ? " <small>" + (cents > 0 ? "+" : "") + cents + " cents</small>" : ""); }
// Cutaway of a box seen from the side with a front port along the bottom. Returns geometry used by callers.
function portedBox(c, G, vbL, dia, lenM, plug, opts) {
  opts = opts || {};
  const side = Math.cbrt(vbL / 1000), maxPx = Math.min(G.h * 0.62, G.w * 0.42), sx = opts.fixed ? maxPx * 0.9 / side : Math.min(maxPx / Math.cbrt(4 / 1000), G.h * 0.78 / side);
  const bw = side * sx, bh = side * sx, x1 = G.w * (opts.right || 0.62) + bw / 2, x0 = x1 - bw, y0 = G.h / 2 - bh / 2;
  c.fillStyle = "#161616"; c.fillRect(x0, y0, bw, bh);
  // air dots inside, squeezed by the plug position
  const sq = plug / 12;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const u = (i + .5) / 9; dot(c, x0 + 6 + u * (bw - 12) * (1 - 0.18 * sq * u), y0 + 8 + (j + .5) / 7 * (bh * 0.72 - 10), 1.8, "rgba(76,201,240,.7)"); }
  c.strokeStyle = COL.ink; c.lineWidth = 3; c.strokeRect(x0, y0, bw, bh);
  // port tube, entering at the front (right side) near the bottom
  const pd = Math.max(dia * sx, 6), pl = lenM * sx, py = y0 + bh - pd / 2 - 8, inside = Math.min(pl, bw - 10), out = Math.min(pl - inside, Math.max(x0 - 24, 0));
  c.fillStyle = COL.bg; c.fillRect(x1 - inside - 1, py - pd / 2, inside + 4, pd);
  c.strokeStyle = COL.port; c.lineWidth = 2; c.beginPath(); c.moveTo(x1 + 2, py - pd / 2); c.lineTo(x1 - inside, py - pd / 2); c.moveTo(x1 + 2, py + pd / 2); c.lineTo(x1 - inside, py + pd / 2); c.stroke();
  if (out > 1) { c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x1 - inside, py - pd / 2); c.lineTo(x1 - inside - out, py - pd / 2); c.moveTo(x1 - inside, py + pd / 2); c.lineTo(x1 - inside - out, py + pd / 2); c.stroke(); c.setLineDash([]); }
  if (opts.flare) { c.beginPath(); c.moveTo(x1 - 14, py - pd / 2); c.quadraticCurveTo(x1, py - pd / 2, x1 + 4, py - pd / 2 - 9); c.moveTo(x1 - 14, py + pd / 2); c.quadraticCurveTo(x1, py + pd / 2, x1 + 4, py + pd / 2 + 9); c.stroke(); }
  // the plug of air in the port
  const plen = Math.min(pl, bw + out) * 0.55, pmid = x1 - Math.min(pl, bw - 10) / 2;
  c.fillStyle = "rgba(255,179,71,.85)"; c.fillRect(pmid - plen / 2 + plug, py - pd / 2 + 2, plen, pd - 4);
  // woofer on the front, upper part
  const R = Math.min(bh * 0.3, 60); c.fillStyle = COL.bg; c.fillRect(x1 - 3, y0 + bh * 0.32 - R * 1.1, 6, R * 2.2);
  driverSide(c, x1, y0 + bh * 0.32, R, -plug * 0.25);
  // 10 cm scale bar
  const sb = 0.1 * sx, by = G.h - 18; c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(G.w - 16 - sb, by); c.lineTo(G.w - 16, by); c.moveTo(G.w - 16 - sb, by - 5); c.lineTo(G.w - 16 - sb, by + 5); c.moveTo(G.w - 16, by - 5); c.lineTo(G.w - 16, by + 5); c.stroke();
  pill(c, "10 cm (3.9 in)", G.w - 16 - sb / 2, by - 20, COL.ink, "center");
  return { x0, x1, y0, bw, bh, py, pd, out, sx };
}
DEMOS.push({
  id: "port-note", group: "Ports", title: "Port tuning",
  more: ["#pn-n"],
  html: () => `<div class="controls">
      ${slider("pn-v", "Box volume", -0.52, 1.78, .01, 0.176, "logL")}
      ${slider("pn-d", "Port diameter", 1, 8, .1, 2, "cm")}
      ${slider("pn-l", "Port length", 1, 40, .5, 15, "cm")}
      <div class="ctl"><span class="lab">Listen</span><div class="btnrow"><button class="btn" id="pn-play" aria-pressed="false">Play</button><button class="btn" id="pn-stop">Stop</button></div></div>
      ${animButton()}
    </div>
    <div class="readout">${stat("pn-fb", "Port tuning")}${stat("pn-n", "Nearest note")}${stat("pn-fit", "Port fit")}</div>
    <div class="stage"><div class="card"><h2>Cutaway, side view</h2><div class="legend"><span><i class="sq" style="background:var(--port)"></i>Port air (mass)</span><span><i class="sq" style="background:var(--velocity)"></i>Box air (spring)</span></div><canvas id="pn-cv"></canvas></div></div>`,
  init() {
    $("pn-play").onclick = () => { if (playTones([[this.fb(), 1]], 0.22)) { $("pn-play").setAttribute("aria-pressed", "true"); $("pn-play").setAttribute("data-playing", "1"); } };
    $("pn-stop").onclick = () => audioStop();
    bindAnimButton(() => this.frame(animTime)); animStart(t => this.frame(tick(t)));
  },
  fb() { return portTune(num("pn-l") / 100, logv("pn-v"), num("pn-d") / 100); },
  draw() {
    const fb = this.fb(), side = Math.cbrt(logv("pn-v") / 1000), L = num("pn-l") / 100;
    setStat("pn-fb", Math.round(fb) + " Hz"); setStat("pn-n", noteName(fb));
    setStat("pn-fit", L <= side * 0.85 ? "Fits inside" : L <= side * 2.5 ? "Needs folding" : "Longer than the box", L > side * 2.5 ? "bad" : "");
    if ($("pn-play").getAttribute("data-playing") && audio.nodes[0]) audio.nodes[0].frequency.setTargetAtTime(fb, audio.ctx.currentTime, 0.03);
    this.frame(animTime);
  },
  frame(t) {
    const G = prep($("pn-cv")), c = G.c, plug = 10 * Math.sin(advance(this, visHz(this.fb())));
    const g = portedBox(c, G, logv("pn-v"), num("pn-d") / 100, num("pn-l") / 100, plug, { right: 0.55 });
    pill(c, "Moves as one mass", g.x1, g.py + g.pd / 2 + 26, COL.port, "center");
    if (g.out > 1) pill(c, "Would need folding", g.x0 - 4, g.py - g.pd / 2 - 22, COL.muted, "right");
    pill(c, "Compresses and expands", g.x0 + g.bw / 2, g.y0 - 18, COL.velocity, "center");
  }
});

// ===== 7. Sealed vs ported =====
const D3 = DRV.d3;
DEMOS.push({
  id: "sealed-ported", group: "Ports", title: "Sealed vs ported",
  more: ["#sp-v", "#sp-l", "#sp-xt"],
  html: () => `<div class="controls">
      <div class="ctl"><span class="lab">Vent</span><div class="btnrow"><button class="btn" data-sv="port" aria-pressed="true">Port</button><button class="btn" data-sv="pr" aria-pressed="false">Passive radiator</button></div></div>
      ${slider("sp-fb", "Tuning", 35, 100, 1, 54, "hz")}
      ${slider("sp-v", "Box volume", -0.22, 0.7, .01, 0.176, "logL")}
      ${slider("sp-l", "Midrange level at 1 m", 70, 100, 1, 80, "db")}
      ${toggles("Show", [["sp-sc", "Cone", true], ["sp-sp", "Port or radiator", true], ["sp-ss", "Sealed box", true]])}
      ${toggles("Protection", [["sp-hp", "Low-cut filter", false]])}
    </div>
    <div class="readout">${stat("sp-f3s", "Sealed −3 dB point")}${stat("sp-f3p", "Ported −3 dB point")}${stat("sp-xt", "Excursion at the tuning")}${stat("sp-xb", "Excursion an octave lower")}</div>
    <div class="stage two"><div class="card"><h2>Bass response</h2><div class="legend"><span><i style="background:var(--accent)"></i><b id="sp-lt" style="font-weight:inherit">Ported (total)</b></span><span><i style="background:var(--ink)"></i>Cone</span><span><i style="background:var(--port)"></i><b id="sp-lp" style="font-weight:inherit">Port</b></span><span><i class="dash" style="color:#9a9a9a"></i>Sealed</span></div><canvas id="sp-plot"></canvas></div>
    <div class="card"><h2>Cone excursion</h2><div class="legend"><span><i style="background:var(--accent)"></i><b id="sp-lx" style="font-weight:inherit">Ported</b></span><span><i class="dash" style="color:#9a9a9a"></i>Sealed</span><span><i class="dash" style="color:var(--pressure)"></i>Travel limit</span></div><canvas id="sp-x"></canvas></div></div>`,
  vent: "port",
  init() {
    ["sp-sc", "sp-sp", "sp-ss", "sp-hp"].forEach(id => $(id).onclick = () => { $(id).setAttribute("aria-pressed", on(id) ? "false" : "true"); this.draw(); });
    document.querySelectorAll("[data-sv]").forEach(b => b.onclick = () => { this.vent = b.dataset.sv; document.querySelectorAll("[data-sv]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); this.draw(); });
    document.querySelectorAll("[data-sv]").forEach(x => x.setAttribute("aria-pressed", x.dataset.sv === this.vent ? "true" : "false"));
  },
  hp(f) { if (!on("sp-hp")) return 1; const fc = num("sp-fb") * 0.8; return 1 / Math.sqrt(1 + Math.pow(fc / f, 4)); },
  draw() {
    const fb = num("sp-fb"), vb = logv("sp-v"), L = num("sp-l"), fs = logSpace(20, 1000, 500);
    const pr = this.vent === "pr", V = f => pr ? passive(f, D3, vb, fb) : vented(f, D3, vb, fb), S = f => sealed(f, D3, vb);
    const nm = pr ? "Passive radiator" : "Ported", part = pr ? "Radiator" : "Port", fp = fb * PR_RATIO;
    $("sp-lt").textContent = nm + " (total)"; $("sp-lp").textContent = part; $("sp-lx").textContent = nm;
    $("sp-f3p").previousElementSibling.textContent = nm + " −3 dB point";
    $("sp-xt").previousElementSibling.textContent = "Excursion at the tuning";
    const hp = f => this.hp(f);
    const f3s = cornerOf(S, 15, 1000), f3p = cornerOf(f => { const r = V(f); return { g: cscale(r.g, hp(f)) }; }, 15, 1000);
    setStat("sp-f3s", Math.round(f3s) + " Hz"); setStat("sp-f3p", Math.round(f3p) + " Hz", f3p < f3s ? "good" : "");
    const xv = f => travelFor(f, L, D3.sd, true) * cabs(V(f).cone) * hp(f), xs = f => travelFor(f, L, D3.sd, true) * cabs(S(f).cone);
    const xt = xv(fb), xb = xv(fb / 2);
    setStat("sp-xt", fmtMM(xt), xt > D3.xmax ? "bad" : "good"); setStat("sp-xb", fmtMM(xb), xb > D3.xmax ? "bad" : "");
    const P = prep($("sp-plot")), fr = freqFrame(P, 20, 1000, -36, 6, "Level (dB)", [-30, -20, -10, 0], [20, 30, 50, 100, 200, 300, 500, 1000]);
    fr.clip();
    if (on("sp-ss")) curve(P.c, fr, fs.map(f => [f, db(cabs(S(f).g))]), "#9a9a9a", 2, [7, 6]);
    if (on("sp-sc")) curve(P.c, fr, fs.map(f => [f, db(cabs(V(f).cone) * hp(f))]), COL.ink, 2);
    if (on("sp-sp")) curve(P.c, fr, fs.map(f => [f, db(cabs(V(f).port) * hp(f))]), COL.port, 2);
    curve(P.c, fr, fs.map(f => [f, db(cabs(V(f).g) * hp(f))]), COL.accent, 3.2);
    vline(P.c, fr, fb, COL.port); P.c.restore();
    pill(P.c, "Tuning " + fb + " Hz", fr.X(fb) + 6, fr.T + 14, COL.port);
    if (pr) { vline(P.c, fr, fp, COL.pressure, [3, 4]); pill(P.c, "Radiator resonance", fr.X(fp) - 6, fr.T + 40, COL.pressure, "right"); }
    if (on("sp-sc")) pill(P.c, "Cone moves least here", fr.X(fb), fr.Y(Math.max(db(cabs(V(fb).cone)) - 9, -33)), COL.ink, "center");
    const X = prep($("sp-x")), xr = freqFrame(X, 20, 1000, 0, 10, "Excursion (mm, one way)", [0, 2, 4, 6, 8, 10], [20, 30, 50, 100, 200, 300, 500, 1000], v => String(v));
    xr.clip();
    hline(X.c, xr, D3.xmax * 1000, COL.pressure, [7, 6], 2);
    if (on("sp-ss")) curve(X.c, xr, fs.map(f => [f, Math.min(xs(f) * 1000, 12)]), "#9a9a9a", 2, [7, 6]);
    curve(X.c, xr, fs.map(f => [f, Math.min(xv(f) * 1000, 12)]), COL.accent, 3.2);
    vline(X.c, xr, fb, COL.port); X.c.restore();
    pill(X.c, "Limit ±" + (D3.xmax * 1000) + " mm", X.w - xr.R - 4, xr.Y(D3.xmax * 1000) - 16, COL.pressure, "right");
    if (xv(25) > D3.xmax) pill(X.c, on("sp-hp") ? "Low-cut filter on" : "Excursion rises below the tuning", xr.X(22), xr.Y(9), on("sp-hp") ? COL.accent : COL.warn);
  }
});

// ===== 8. Port noise =====
const PN = { vb: 1.5, fb: 70 };
DEMOS.push({
  id: "port-noise", group: "Ports", title: "Port noise",
  more: ["#pz-len", "#pz-fit"],
  html: () => `<div class="controls">
      ${slider("pz-l", "Midrange level at 1 m", 70, 100, 1, 80, "db")}
      ${slider("pz-d", "Port diameter", 1, 5, .1, 1.8, "cm")}
      ${toggles("Port ends", [["pz-fl", "Flared", false]])}
      ${animButton()}
    </div>
    <div class="readout">${stat("pz-len", "Port length needed")}${stat("pz-fit", "In a 1.5 L box")}${stat("pz-v", "Peak air speed")}${stat("pz-st", "Port noise")}</div>
    <div class="stage two"><div class="card"><h2>Cutaway, side view</h2><canvas id="pz-cv"></canvas></div>
    <div class="card"><h2>Air speed in the port</h2><div class="legend"><span><i style="background:var(--port)"></i>Air speed</span><span><i class="dash" style="color:var(--pressure)"></i>Noise threshold (approx.)</span></div><canvas id="pz-plot"></canvas></div></div>`,
  init() { $("pz-fl").onclick = () => { $("pz-fl").setAttribute("aria-pressed", on("pz-fl") ? "false" : "true"); this.draw(); }; bindAnimButton(() => this.frame(animTime)); animStart(t => this.frame(tick(t))); },
  limit() { return on("pz-fl") ? 25 : 17; },
  speed(f) { const dia = num("pz-d") / 100, Sp = Math.PI * dia * dia / 4, pp = splToPa(num("pz-l")) * cabs(vented(f, D3, PN.vb, PN.fb).port); return 2 * Math.SQRT2 * pp * TAU / (RHO * TAU * f) / Sp; }, // full space: twice the half-space value
  draw() {
    const dia = num("pz-d") / 100, len = portLength(PN.fb, PN.vb, dia), side = Math.cbrt(PN.vb / 1000), fs = logSpace(20, 300, 300);
    let vmax = 0, fmax = PN.fb; fs.forEach(f => { const v = this.speed(f); if (v > vmax) { vmax = v; fmax = f; } });
    this.vmax = vmax;
    setStat("pz-len", fmtLen(Math.max(len, 0)) + " <small>(" + (Math.max(len, 0) / IN).toFixed(1) + " in)</small>");
    setStat("pz-fit", len <= side * 0.85 ? "Fits straight" : len <= side * 2.5 ? "Needs folding" : "Too long to fit", len > side * 2.5 ? "bad" : len > side * 0.85 ? "" : "good");
    setStat("pz-v", vmax.toFixed(1) + " m/s", vmax > this.limit() ? "bad" : "good");
    setStat("pz-st", vmax > this.limit() * 1.4 ? "Loud chuffing" : vmax > this.limit() ? "Some chuffing" : "Quiet", vmax > this.limit() ? "bad" : "good");
    const P = prep($("pz-plot")), top = Math.max(40, Math.ceil(vmax / 10) * 10 + 10), tk = []; for (let v = 0; v <= top; v += top > 60 ? 20 : 10) tk.push(v);
    const fr = freqFrame(P, 20, 300, 0, top, "Air speed (m/s)", tk, [20, 30, 50, 100, 200, 300], v => String(v));
    fr.clip(); hline(P.c, fr, this.limit(), COL.pressure, [7, 6], 2);
    curve(P.c, fr, fs.map(f => [f, this.speed(f)]), COL.port, 3.2); dot(P.c, fr.X(fmax), fr.Y(vmax), 6, COL.port); P.c.restore();
    pill(P.c, "Noise above about " + this.limit() + " m/s (" + (on("pz-fl") ? "flared" : "straight") + ")", P.w - fr.R - 4, fr.Y(this.limit()) - 16, COL.pressure, "right");
    this.frame(animTime);
  },
  frame(t) {
    const G = prep($("pz-cv")), c = G.c, dia = num("pz-d") / 100, len = Math.max(portLength(PN.fb, PN.vb, dia), 0.01), pph = advance(this, visHz(PN.fb)), plug = 8 * Math.sin(pph);
    const g = portedBox(c, G, PN.vb, dia, len, plug, { flare: on("pz-fl"), fixed: true, right: 0.58 });
    const v = this.vmax || 0, lim = this.limit(), n = Math.min(14, 3 + Math.round(v / 3));
    // air streaks leaving and entering the port mouth
    for (let i = 0; i < n; i++) {
      const ph = (t * (0.3 + v / 30) + i / n) % 1, dir = Math.cos(pph) >= 0 ? 1 : -1, x = g.x1 + 6 + ph * 70, y = g.py + (i % 3 - 1) * g.pd * 0.25;
      c.strokeStyle = "rgba(255,179,71," + (0.9 - ph * 0.8) + ")"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12 * dir, y); c.stroke();
    }
    if (v > lim) { const k = Math.min(1, (v - lim) / lim); c.strokeStyle = "rgba(255,122,107," + (0.5 + 0.5 * k) + ")"; c.lineWidth = 2;
      for (let i = 0; i < 4 + 6 * k; i++) { const a = t * 6 + i * 1.7, rx = g.x1 + 18 + (i * 13) % 50, ry = g.py + Math.sin(a) * g.pd * 0.8; c.beginPath(); c.arc(rx, ry, 4 + (i % 3) * 2, a, a + 4); c.stroke(); }
      pill(c, "Chuffing", g.x1 + 12, g.py + g.pd + 28, COL.warn); }
    if (g.out > 1) pill(c, "Port longer than the box", g.x0 - 4, g.py + 32, COL.muted, "right");
  }
});
