
// ===== 1. Moving air =====
DEMOS.push({
  id: "moving-air", group: "Drivers and boxes", title: "Speaker basics",
  more: ["#ma-l", "#ma-w", "#ma-per", "#ma-cyc"],
  html: () => `<div class="controls">
      ${slider("ma-f", "Frequency", 1.301, 3.301, .005, 2, "loghz")}
      ${slider("ma-l", "Motion scale", 1, 10, 1, 6, "n")}
      ${selectBox("ma-w", "View width", [["1", "1 m (3.3 ft)"], ["4", "4 m (13 ft)"], ["16", "16 m (52 ft)"]], "4")}
      ${animButton()}
    </div>
    <div class="readout">${stat("ma-wl", "One wavelength")}${stat("ma-per", "Period")}${stat("ma-cyc", "Cycles in view")}${stat("ma-slow", "Slowed down by")}</div>
    <div class="stage"><div class="card"><div class="legend"><span><i class="sq" style="background:var(--signal)"></i>Signal</span><span><i class="sq" style="background:var(--pressure)"></i>Higher pressure</span><span><i class="sq" style="background:var(--low)"></i>Lower pressure</span><span><i class="sq" style="background:var(--velocity)"></i>Air particle (moves in place)</span></div><canvas id="ma-cv"></canvas></div></div>`,
  init() { bindAnimButton(() => this.frame(animTime)); animStart(t => this.frame(tick(t))); },
  draw() {
    const f = logv("ma-f"), lam = C / f, Wm = num("ma-w");
    setStat("ma-wl", lam >= 1 ? lam.toFixed(2) + " m <small>(" + (lam / FT).toFixed(1) + " ft)</small>" : (lam * 100).toFixed(1) + " cm <small>(" + (lam / IN).toFixed(1) + " in)</small>");
    setStat("ma-per", (1000 / f).toFixed(f > 100 ? 2 : 1) + " ms");
    setStat("ma-cyc", (Wm / lam < 1 ? (Wm / lam).toFixed(2) : (Wm / lam).toFixed(1)));
    setStat("ma-slow", slowStr(f));
    this.frame(animTime);
  },
  frame(t) {
    const G = prep($("ma-cv")), c = G.c, w = G.w, h = G.h;
    const f = logv("ma-f"), lam = C / f, Wm = num("ma-w"), lv = num("ma-l") / 10;
    const R = Math.min(h * 0.3, 90), x0 = Math.min(150, w * 0.18) + R * 1.3, cy = h * 0.45, fx0 = x0 + 14, fx1 = w - 16, fw = fx1 - fx0;
    const lamPx = lam / Wm * fw, k = TAU / lamPx, ph = advance(this, visHz(f)), A = 2 + 5 * lv;
    // pressure field spreading out from the cone in rings, fading with distance and toward the edges
    const cell = 4, gw = Math.ceil((w - x0) / cell), gh = Math.ceil(h / cell);
    if (!this.fld || this.fld.gw !== gw || this.fld.gh !== gh || this.fld.x0 !== x0) {
      const r = new Float32Array(gw * gh), fade = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const px = x0 + (i + .5) * cell, py = (j + .5) * cell, d = Math.hypot(px - x0, py - cy);
        const edge = Math.min(1, (w - px) / 60, py / 50, (h - py) / 50, (px - x0) / 40), ang = 0.35 + 0.65 * Math.max(0, (px - x0) / (d || 1));
        r[j * gw + i] = d; fade[j * gw + i] = Math.max(0, edge) * ang * (1 / (1 + d / (w * 0.6)));
      }
      const cv = document.createElement("canvas"); cv.width = gw; cv.height = gh;
      this.fld = { gw, gh, x0, r, fade, cv, img: cv.getContext("2d").createImageData(gw, gh) };
    }
    { const F = this.fld, dd = F.img.data, gain = 0.3 + 0.7 * lv, pr = [255, 122, 107], lo = [61, 90, 158];
      for (let n = 0; n < gw * gh; n++) { const p = Math.cos(ph - k * F.r[n]), a = Math.abs(p) * F.fade[n] * gain, col = p > 0 ? pr : lo;
        dd[n * 4] = col[0]; dd[n * 4 + 1] = col[1]; dd[n * 4 + 2] = col[2]; dd[n * 4 + 3] = Math.min(255, a * 255); }
      F.cv.getContext("2d").putImageData(F.img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(F.cv, x0, 0, gw * cell, gh * cell); }
    // air particles, each moving back and forth along the direction the sound travels
    const sp = Math.max(14, Math.min(19, h / 22)), hiX = x0 + 14 + Math.round(fw * 0.33 / sp) * sp, hiY = cy;
    if (lamPx >= 3 * sp) {
    for (let y = cy - Math.floor(cy / sp) * sp; y < h; y += sp) for (let x = x0 + 14; x < w - 6; x += sp) {
      const dx = x - x0, dy = y - cy, d = Math.hypot(dx, dy) || 1, edge = Math.min(1, (w - x) / 60, y / 40, (h - y) / 40, (x - x0) / 40) * (0.35 + 0.65 * Math.max(0, dx / d));
      if (edge <= 0 || d < R * 0.9) continue;
      if (Math.abs(x - hiX) < 1 && Math.abs(y - hiY) < 1) continue;
      const m = A * Math.sin(ph - k * d);
      dot(c, x + m * dx / d, y + m * dy / d, 2.1, "rgba(255,255,255," + (0.8 * edge).toFixed(2) + ")");
    }
    { const d = hiX - x0, m = A * Math.sin(ph - k * d);
      c.strokeStyle = COL.velocity; c.lineWidth = 2; c.beginPath(); c.moveTo(hiX - A, hiY + 11); c.lineTo(hiX + A, hiY + 11); c.stroke();
      dot(c, hiX + m, hiY, 5.5, COL.velocity); }
    } else pill(c, "Too short to show at this width", x0 + 20, 18, COL.muted);
    // driver
    driverSide(c, x0, cy, R, A * 0.9 * Math.sin(ph));
    // speaker wires carrying the signal, + on top and - below
    const sig = Math.sin(ph), mbx = x0 - R * 0.75 - R * 0.45, wy = R * 0.13, wx0 = 22, sp2 = 16, shift = 7 * sig;
    [[cy - wy, "+", 1], [cy + wy, "−", -1]].forEach(([y, lab, dir]) => {
      c.strokeStyle = "#555"; c.lineWidth = 4; c.beginPath(); c.moveTo(wx0, y); c.lineTo(mbx, y); c.stroke();
      c.strokeStyle = COL.signal; c.globalAlpha = 0.25 + 0.75 * Math.abs(sig); c.lineWidth = 2; c.beginPath(); c.moveTo(wx0, y); c.lineTo(mbx, y); c.stroke(); c.globalAlpha = 1;
      for (let x = wx0 + 8; x < mbx - 4; x += sp2) { const xx = x + dir * shift; if (xx > wx0 && xx < mbx) dot(c, xx, y, 2.6, COL.signal); }
      c.fillStyle = COL.ink; c.font = FONTB; c.textAlign = "center"; c.fillText(lab, wx0 - 10, y); c.font = FONT;
    });
    // small trace of the signal, the cone follows it
    const sx0 = wx0, sx1 = Math.max(mbx, wx0 + 120), sy0 = h - 120, sh = 56;
    c.strokeStyle = COL.line; c.lineWidth = 1; c.strokeRect(sx0, sy0, sx1 - sx0, sh);
    c.strokeStyle = COL.signal; c.lineWidth = 2; c.beginPath();
    const cyc = visHz(f) * 3; // the last 3 seconds of the slowed-down signal, so higher notes show more, shorter cycles
    for (let i = 0; i <= 240; i++) { const xx = sx0 + (sx1 - sx0) * i / 240, v = Math.sin(ph - (1 - i / 240) * TAU * cyc); i ? c.lineTo(xx, sy0 + sh / 2 - v * sh * 0.4) : c.moveTo(xx, sy0 + sh / 2 - v * sh * 0.4); }
    c.stroke(); dot(c, sx1, sy0 + sh / 2 - sig * sh * 0.4, 4.5, COL.signal);
    c.fillStyle = COL.muted; c.textAlign = "left"; c.fillText("Signal", sx0, sy0 - 12);
    // wavelength ruler
    const ry = h - 26;
    if (lamPx < fw - 10) {
      const rx0 = fx0 + 6, rx1 = rx0 + lamPx;
      c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx0, ry); c.lineTo(rx1, ry); c.moveTo(rx0, ry - 7); c.lineTo(rx0, ry + 7); c.moveTo(rx1, ry - 7); c.lineTo(rx1, ry + 7); c.stroke();
      pill(c, "One wavelength", (rx0 + rx1) / 2, ry - 20, COL.ink, "center");
    } else pill(c, "Wavelength is wider than the view", fx0 + 6, ry - 10, COL.muted);
  }
});

// ===== 2. Cone travel =====
DEMOS.push({
  id: "cone-travel", group: "Drivers and boxes", title: "Speaker excursion",
  more: ["#ct-lim", "#ct-max"],
  html: () => `<div class="controls">
      ${slider("ct-f", "Frequency", 1.301, 2.699, .005, 1.699, "loghz")}
      ${selectBox("ct-s", "Cone size", SIZES.map(s => [s.id, s.name]), "s3")}
      ${slider("ct-l", "Level at 1 m", 70, 110, 1, 90, "db")}
    </div>
    <div class="readout">${stat("ct-x", "Excursion needed")}${stat("ct-lim", "Typical excursion limit")}${stat("ct-max", "Max level within the limit")}${stat("ct-oct", "One octave lower")}</div>
    <div class="stage two"><div class="card"><h2>Cone</h2><canvas id="ct-cv"></canvas></div>
    <div class="card"><h2>Excursion by frequency</h2><div class="legend"><span><i style="background:var(--accent)"></i>This cone</span><span><i style="background:#555"></i>Other sizes</span><span><i class="dash" style="color:var(--pressure)"></i>Typical limit</span></div><canvas id="ct-plot"></canvas></div></div>`,
  init() { animStart(t => this.frame(tick(t))); },
  size() { return SIZES.find(s => s.id === $("ct-s").value); },
  draw() {
    const f = logv("ct-f"), L = num("ct-l"), s = this.size(), x = travelFor(f, L, s.sd);
    setStat("ct-x", fmtMM(x), x > s.xmax ? "bad" : "good");
    setStat("ct-lim", "±" + fmtMM(s.xmax));
    setStat("ct-max", Math.round(L + db(s.xmax / x)) + " dB");
    setStat("ct-oct", fmtMM(x * 4));
    const P = prep($("ct-plot")), fr = freqFrame(P, 20, 500, -2, 3, "Excursion (mm, one way)", [-2, -1, 0, 1, 2, 3], [20, 30, 50, 100, 200, 300, 500], v => String(Math.pow(10, v + 0)));
    fr.clip(); const fs = logSpace(20, 500, 200);
    SIZES.forEach(z => { if (z.id !== s.id) curve(P.c, fr, fs.map(q => [q, Math.log10(travelFor(q, L, z.sd) * 1000)]), "#4a4a4a", 1.5); });
    hline(P.c, fr, Math.log10(s.xmax * 1000), COL.pressure, [7, 6], 2);
    curve(P.c, fr, fs.map(q => [q, Math.log10(travelFor(q, L, s.sd) * 1000)]), COL.accent, 3);
    dot(P.c, fr.X(f), fr.Y(Math.log10(x * 1000)), 6, COL.accent); P.c.restore();
    pill(P.c, s.name, fr.X(28), fr.Y(Math.log10(travelFor(28, L, s.sd) * 1000)) + (travelFor(28, L, s.sd) * 1000 > 300 ? 22 : -22), COL.accent);
    this.frame(animTime);
  },
  frame(t) {
    const G = prep($("ct-cv")), c = G.c, s = this.size(), f = logv("ct-f"), x = travelFor(f, num("ct-l"), s.sd), over = x > s.xmax;
    const R = Math.min(G.h * 0.34, G.w * 0.26), cx0 = G.w * 0.5, cy = G.h * 0.52, scale = R * 0.2 / s.xmax;
    const amp = Math.min(x, s.xmax * 1.6) * scale, off = amp * Math.sin(advance(this, visHz(f)));
    // limit marks at the cone's outer edge
    c.strokeStyle = COL.pressure; c.lineWidth = 2; c.setLineDash([6, 5]);
    [-1, 1].forEach(sg => { const lx = cx0 + sg * s.xmax * scale; c.beginPath(); c.moveTo(lx, cy - R * 1.25); c.lineTo(lx, cy + R * 1.25); c.stroke(); });
    c.setLineDash([]);
    driverSide(c, cx0, cy, R, over ? clampv(off, -s.xmax * scale, s.xmax * scale) : off, { over });
    pill(c, "Limit", cx0 + s.xmax * scale + 8, cy - R * 1.25 + 4, COL.pressure);
    pill(c, over ? "Over the limit" : "Within the limit", G.w / 2, G.h - 22, over ? COL.warn : COL.accent, "center");
    pill(c, s.name + " cone (not to scale)", 8, 18, COL.muted);
  }
});

// ===== 3. Front wave, back wave =====
DEMOS.push({
  id: "front-back", group: "Drivers and boxes", title: "Speaker cabinets",
  more: ["#fb-d", "#fb-c"],
  html: () => `<div class="controls">
      <div class="ctl"><span class="lab">Setup</span><div class="btnrow"><button class="btn" data-fb="bare" aria-pressed="true">Bare driver</button><button class="btn" data-fb="wall" aria-pressed="false">Open baffle</button><button class="btn" data-fb="box" aria-pressed="false">In a box</button></div></div>
      ${slider("fb-b", "Baffle width", .3, 3, .05, 1.2, "m")}
      ${slider("fb-f", "Frequency", 1.477, 3, .005, 1.903, "loghz")}
      ${animButton()}
    </div>
    <div class="readout">${stat("fb-d", "Back wave's extra distance")}${stat("fb-c", "Cancels below about")}${stat("fb-l", "Level vs. a box")}</div>
    <div class="stage two"><div class="card"><h2>Top view</h2><div class="legend"><span><i class="sq" style="background:var(--pressure)"></i>Higher pressure</span><span><i class="sq" style="background:var(--low)"></i>Lower pressure</span></div><canvas id="fb-cv"></canvas></div>
    <div class="card"><h2>Level in front of the speaker</h2><div class="legend"><span><i style="background:var(--accent)"></i>This setup</span><span><i style="background:var(--ink)"></i>In a box</span></div><canvas id="fb-plot"></canvas></div></div>`,
  mode: "bare",
  init() {
    document.querySelectorAll("[data-fb]").forEach(b => b.onclick = () => { this.mode = b.dataset.fb; document.querySelectorAll("[data-fb]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); this.cache = null; this.draw(); });
    document.querySelectorAll("[data-fb]").forEach(x => x.setAttribute("aria-pressed", x.dataset.fb === this.mode ? "true" : "false"));
    bindAnimButton(() => this.frame(animTime)); animStart(t => this.frame(tick(t)));
  },
  wb() { return this.mode === "bare" ? 0.13 : num("fb-b"); },
  // Pressure at a point, complex, relative to the front source at 1 m
  field(x, y, k, f) {
    const r = Math.max(Math.hypot(x, y), 0.06), Wb = this.wb(), e = Wb / 2;
    if (this.mode === "box") { return cscale(cexp(-k * r), 1 / r); }
    const d1 = Math.hypot(x, y - e), d2 = Math.hypot(x, y + e);
    const edge = cadd(cscale(cexp(-k * (e + d1)), 0.5 / (e + d1)), cscale(cexp(-k * (e + d2)), 0.5 / (e + d2)));
    const direct = cscale(cexp(-k * r), 1 / r);
    return x >= 0 ? csub(direct, edge) : csub(edge, direct);
  },
  onaxis(f) {
    if (this.mode === "box") return 0;
    const k = TAU * f / C, r = 2, p = this.field(r, 0, k, f), ref = 1 / r;
    // above the point where the edge path is a half wavelength, real edges diffract less: smooth toward the direct sound
    const D = this.wb() / 2 + Math.hypot(r, this.wb() / 2) - r, f1 = C / D;
    const wgt = 1 / (1 + Math.pow(f / f1, 2));
    const v = db(cabs(p) / ref);
    return wgt * v;
  },
  draw() {
    const f = logv("fb-f"), Wb = this.wb(), D = this.mode === "box" ? 0 : Wb / 2 + Math.hypot(2, Wb / 2) - 2;
    $("fb-b").disabled = this.mode !== "wall";
    setStat("fb-d", this.mode === "box" ? "Sealed in the box" : fmtLen(D) + " <small>(" + (D / FT).toFixed(1) + " ft)</small>");
    setStat("fb-c", this.mode === "box" ? "No cancellation" : Math.round(C / (6 * D)) + " Hz");
    const lv = this.onaxis(f); setStat("fb-l", (lv > -0.5 ? "" : "") + lv.toFixed(1) + " dB", lv < -6 ? "bad" : "");
    const P = prep($("fb-plot")), fr = freqFrame(P, 20, 2000, -40, 10, "Level (dB)", [-40, -30, -20, -10, 0, 10], [20, 50, 100, 200, 500, 1000, 2000]);
    fr.clip(); const fs = logSpace(20, 2000, 500);
    curve(P.c, fr, [[20, 0], [2000, 0]], COL.ink, 2);
    curve(P.c, fr, fs.map(q => [q, this.onaxis(q)]), COL.accent, 3);
    dot(P.c, fr.X(f), fr.Y(lv), 6, COL.accent); P.c.restore();
    if (this.mode !== "box") pill(P.c, "Front and back waves cancel", fr.X(30), fr.Y(clampv(this.onaxis(30), -36, 0)) - 22, COL.accent);
    this.cache = null; this.frame(animTime);
  },
  frame(t) {
    const G = prep($("fb-cv")), c = G.c, w = G.w, h = G.h, f = logv("fb-f"), k = TAU * f / C;
    const Wm = 6, Hm = Wm * h / w, gw = 150, gh = Math.max(20, Math.round(gw * h / w));
    const key = [f, this.mode, this.wb(), gw, gh].join("|");
    if (!this.cache || this.cache.key !== key) {
      const re = new Float32Array(gw * gh), im = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const x = -Wm * 0.4 + (i + .5) / gw * Wm, y = Hm / 2 - (j + .5) / gh * Hm, p = this.field(x, y, k, f);
        re[j * gw + i] = p[0]; im[j * gw + i] = p[1];
      }
      const cv = document.createElement("canvas"); cv.width = gw; cv.height = gh;
      this.cache = { key, re, im, cv, img: cv.getContext("2d").createImageData(gw, gh) };
    }
    const { re, im, cv, img } = this.cache, wt = advance(this, visHz(f)), cs = Math.cos(wt), sn = Math.sin(wt), d = img.data;
    const pr = [255, 122, 107], lo = [61, 90, 158];
    for (let n = 0; n < gw * gh; n++) {
      const v = Math.tanh((re[n] * cs - im[n] * sn) * 3), col = v > 0 ? pr : lo, a = Math.abs(v);
      d[n * 4] = col[0] * a; d[n * 4 + 1] = col[1] * a; d[n * 4 + 2] = col[2] * a; d[n * 4 + 3] = 255;
    }
    cv.getContext("2d").putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, w, h);
    // the hardware, drawn to scale
    const sx = w / Wm, X0 = Wm * 0.4 * sx, Y0 = h / 2;
    if (this.mode === "box") { c.fillStyle = "#2a2a2a"; c.fillRect(X0 - 0.3 * sx, Y0 - 0.2 * sx, 0.3 * sx, 0.4 * sx); c.strokeStyle = COL.ink; c.lineWidth = 2; c.strokeRect(X0 - 0.3 * sx, Y0 - 0.2 * sx, 0.3 * sx, 0.4 * sx); }
    else { const e = this.wb() / 2 * sx; c.fillStyle = COL.ink; c.fillRect(X0 - 3, Y0 - Math.max(e, 4), 6, Math.max(e, 4) * 2); }
    c.fillStyle = COL.accent; c.beginPath(); c.arc(X0 + 2, Y0, 5, 0, TAU); c.fill();
    pill(c, this.mode === "box" ? "Back wave trapped in the box" : this.mode === "wall" ? "Baffle between front and back" : "Nothing between front and back", 10, 18, COL.ink);
    // scale bar: 1 m
    c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(w - 16 - sx, h - 16); c.lineTo(w - 16, h - 16); c.stroke();
    pill(c, "1 m", w - 16 - sx / 2, h - 34, COL.ink, "center");
  }
});

// ===== 4. The box is an air spring =====
DEMOS.push({
  id: "air-spring", group: "Drivers and boxes", title: "The box is an air spring",
  more: ["#as-q", "#as-a"],
  html: () => `<div class="controls">
      ${selectBox("as-d", "Driver", [["d3", "3 inch woofer"], ["d5", "5 inch woofer"], ["d8", "8 inch woofer"]], "d3")}
      ${slider("as-v", "Box volume", -0.6, 2, .01, 0.176, "logL")}
      ${animButton()}
    </div>
    <div class="readout">${stat("as-fc", "Box resonance")}${stat("as-f3", "−3 dB point")}${stat("as-q", "Q")}${stat("as-a", "Air spring vs. suspension")}</div>
    <div class="stage two"><div class="card"><h2>Inside the box</h2><canvas id="as-cv"></canvas></div>
    <div class="card"><h2>Bass response</h2><div class="legend"><span><i style="background:var(--accent)"></i>This box</span><span><i class="dash" style="color:#ffffff"></i>Very large box</span></div><canvas id="as-plot"></canvas></div></div>`,
  init() { bindAnimButton(() => this.frame(animTime)); animStart(t => this.frame(tick(t))); },
  draw() {
    const d = DRV[$("as-d").value], vb = logv("as-v"), a = d.vas / vb, qtc = d.qts * Math.sqrt(1 + a);
    const f3 = cornerOf(f => sealed(f, d, vb), 10, 2000);
    setStat("as-f3", Math.round(f3) + " Hz"); setStat("as-a", (a < 10 ? a.toFixed(1) : Math.round(a)) + "× <small>as stiff</small>"); setStat("as-q", qtc.toFixed(2) + " <small>" + (qtc > 1 ? "boomy peak" : qtc > 0.8 ? "slight bump" : qtc >= 0.6 ? "flattest" : "gentle slope") + "</small>");
    setStat("as-fc", Math.round(d.fs * Math.sqrt(1 + a)) + " Hz");
    const P = prep($("as-plot")), fr = freqFrame(P, 20, 1000, -30, 6, "Level (dB)", [-30, -20, -10, 0], [20, 30, 50, 100, 200, 300, 500, 1000]);
    fr.clip(); const fs = logSpace(20, 1000, 400);
    curve(P.c, fr, fs.map(q => [q, db(cabs(sealed(q, d, 1e6).g))]), COL.ink, 2, [7, 6]);
    curve(P.c, fr, fs.map(q => [q, db(cabs(sealed(q, d, vb).g))]), COL.accent, 3);
    vline(P.c, fr, f3, COL.accent); P.c.restore();
    pill(P.c, "3 dB down at " + Math.round(f3) + " Hz", fr.X(f3) + 8, fr.Y(-20), COL.accent);
    this.frame(animTime);
  },
  frame(t) {
    const G = prep($("as-cv")), c = G.c, d = DRV[$("as-d").value], vb = logv("as-v"), a = d.vas / vb;
    const frac = (Math.log10(vb) + 0.6) / 2.6, bh = G.h * (0.3 + 0.55 * frac), bw = Math.min(G.w * 0.75, bh * 0.9 + 60);
    const x1 = G.w / 2 + bw / 2, x0 = x1 - bw, y0 = G.h / 2 - bh / 2;
    c.fillStyle = "#161616"; c.fillRect(x0, y0, bw, bh); c.strokeStyle = COL.ink; c.lineWidth = 3; c.strokeRect(x0, y0, bw, bh);
    const R = Math.min(bh * 0.32, 70), off = 7 * Math.sin(advance(this, visHz(d.fs * Math.sqrt(1 + a))));
    // spring from the back wall to the cone
    const sx0 = x0 + 6, sx1 = x1 - R * 0.75 - 10 + off, turns = 9, amp = 10 + 16 * Math.min(1, Math.log10(1 + a) / 1.3);
    c.strokeStyle = COL.velocity; c.lineWidth = 1.5 + 3.5 * Math.min(1, Math.log10(1 + a) / 1.3); c.beginPath(); c.moveTo(sx0, G.h / 2);
    for (let i = 1; i <= turns * 2; i++) c.lineTo(sx0 + (sx1 - sx0) * i / (turns * 2), G.h / 2 + (i % 2 ? -amp : amp));
    c.lineTo(sx1, G.h / 2); c.stroke();
    c.fillStyle = COL.bg; c.fillRect(x1 - 3, G.h / 2 - R * 1.1, 6, R * 2.2);
    driverSide(c, x1, G.h / 2, R, off);
    pill(c, "Air spring " + (a < 10 ? a.toFixed(1) : Math.round(a)) + "× as stiff as the suspension", G.w / 2, Math.max(18, y0 - 18), COL.velocity, "center");
  }
});

// ===== 5. Pick two =====
const IRON_K = 2.6e-6; // efficiency = K × f3³ × Vb (m³); a rule-of-thumb constant for typical designs
const sensFrom = (vbL, f3) => 112 + 10 * Math.log10(IRON_K * f3 * f3 * f3 * vbL / 1000);
const PRESETS = [
  { name: "3 inch desktop monitor", vb: 1.5, f3: 60 },
  { name: "8 inch studio monitor", vb: 35, f3: 38 },
  { name: "12 inch PA speaker", vb: 60, f3: 55 },
  { name: "15 inch subwoofer", vb: 120, f3: 28 }
];
DEMOS.push({
  id: "pick-two", group: "Drivers and boxes", title: "Hofmann’s Iron Law",
  more: ["#pt-w"],
  html: () => `<div class="controls">
      ${selectBox("pt-lock", "Solve for", [["sens", "Sensitivity"], ["vb", "Box volume"], ["f3", "Low-frequency cutoff"]], "sens")}
      ${slider("pt-v", "Box volume", -0.3, 2.3, .01, 0.176, "logL")}
      ${slider("pt-f", "Low-frequency cutoff (−3 dB)", 1.301, 2.301, .005, 1.778, "loghz")}
      ${slider("pt-s", "Sensitivity (1 W, 1 m)", 70, 100, .5, 81, "db")}
    </div>
    <div class="readout">${stat("pt-vo", "Box volume")}${stat("pt-fo", "Low-frequency cutoff (−3 dB)")}${stat("pt-so", "Sensitivity (1 W, 1 m)")}${stat("pt-w", "Power for 100 dB at 1 m")}</div>
    <div class="stage two"><div class="card"><h2>The trade-off</h2><canvas id="pt-tri"></canvas></div>
    <div class="card"><h2>Typical speakers</h2><canvas id="pt-bars"></canvas></div></div>`,
  solve() {
    const lock = $("pt-lock").value; let vb = logv("pt-v"), f3 = logv("pt-f"), s = num("pt-s");
    const eta = Math.pow(10, (s - 112) / 10);
    if (lock === "sens") s = sensFrom(vb, f3);
    else if (lock === "vb") vb = eta / (IRON_K * f3 * f3 * f3) * 1000;
    else f3 = Math.cbrt(eta / (IRON_K * vb / 1000));
    return { vb, f3, s, lock };
  },
  init() {
    const cv = $("pt-tri"); cv.style.cursor = "grab"; cv.style.touchAction = "none";
    // drag the green dot: find the box volume and cutoff (on the Iron Law) whose dot lands nearest the pointer
    const pick = e => {
      if (!this.place) return;
      const rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
      let best = null;
      const test = (lv, lf) => {
        lv = clampv(lv, -0.3, 2.3); lf = clampv(lf, 1.301, 2.301);
        const vb = Math.pow(10, lv), f3 = Math.pow(10, lf), sn = sensFrom(vb, f3);
        if (sn < 70 || sn > 100) return;
        const q = this.place(vb, f3, sn), d = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y);
        if (!best || d < best.d) best = { d, lv, lf, sn };
      };
      for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) test(-0.3 + 2.6 * i / 60, 1.301 + j / 60);
      if (!best) return;
      const cv0 = best.lv, cf0 = best.lf;
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) test(cv0 + i * 0.0045, cf0 + j * 0.0018);
      $("pt-v").value = best.lv; $("pt-f").value = best.lf; $("pt-s").value = clampv(best.sn, 70, 100);
      syncOutputs($("main")); this.draw();
    };
    let dragging = false;
    cv.addEventListener("pointerdown", e => { dragging = true; try { cv.setPointerCapture(e.pointerId); } catch (err) {} cv.style.cursor = "grabbing"; pick(e); });
    cv.addEventListener("pointermove", e => { if (dragging) pick(e); });
    const end = () => { dragging = false; cv.style.cursor = "grab"; };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  },
  scores(vb, f3, s) { return [1 - clampv((Math.log10(vb) + 0.3) / 2.6, 0, 1), 1 - clampv((Math.log10(f3) - 1.301) / 1, 0, 1), clampv((s - 70) / 30, 0, 1)]; },
  draw() {
    const r = this.solve();
    ["pt-v", "pt-f", "pt-s"].forEach(id => { $(id).disabled = false; $(id).closest(".ctl").style.opacity = 1; });
    const lockId = { sens: "pt-s", vb: "pt-v", f3: "pt-f" }[r.lock]; $(lockId).disabled = true; $(lockId).closest(".ctl").style.opacity = .55;
    if (r.lock === "sens") $("pt-s").value = clampv(r.s, 70, 100); else if (r.lock === "vb") $("pt-v").value = clampv(Math.log10(r.vb), -0.3, 2.3); else $("pt-f").value = clampv(Math.log10(r.f3), 1.301, 2.301);
    syncOutputs($("main"));
    setStat("pt-vo", (r.vb < 10 ? r.vb.toFixed(1) : Math.round(r.vb)) + " L <small>(" + (r.vb * 0.0353).toFixed(r.vb < 3 ? 2 : 1) + " cu ft)</small>");
    setStat("pt-fo", Math.round(r.f3) + " Hz"); setStat("pt-so", r.s.toFixed(1) + " dB");
    const wts = Math.pow(10, (100 - r.s) / 10); setStat("pt-w", fmtW(wts), wts > 200 ? "bad" : "");
    // triangle
    const G = prep($("pt-tri")), c = G.c, cxm = G.w / 2, side = Math.min(G.w - 170, (G.h - 100) / 0.866), top = (G.h - side * 0.866) / 2 - 6;
    const P = [[cxm, top], [cxm - side / 2, top + side * 0.866], [cxm + side / 2, top + side * 0.866]]; // small, deep, loud
    c.fillStyle = "#151515"; c.strokeStyle = COL.line; c.lineWidth = 2; c.beginPath(); c.moveTo(...P[0]); c.lineTo(...P[1]); c.lineTo(...P[2]); c.closePath(); c.fill(); c.stroke();
    const place = (vb, f3, s) => { const w = this.scores(vb, f3, s).map(v => Math.pow(v, 1.6) + 0.04), t = w[0] + w[1] + w[2]; return [(w[0] * P[0][0] + w[1] * P[1][0] + w[2] * P[2][0]) / t, (w[0] * P[0][1] + w[1] * P[1][1] + w[2] * P[2][1]) / t]; };
    PRESETS.forEach((p, i) => { const q = place(p.vb, p.f3, sensFrom(p.vb, p.f3)); dot(c, q[0], q[1], 6, "#777"); c.fillStyle = COL.muted; c.textAlign = i % 2 ? "left" : "right"; c.fillText(p.name, q[0] + (i % 2 ? 12 : -12), q[1]); });
    const q = place(r.vb, r.f3, r.s); this.place = place; dot(c, q[0], q[1], 10, COL.accent);
    pill(c, "Small box", P[0][0], P[0][1] - 18, COL.ink, "center");
    pill(c, "Deep bass", P[1][0], P[1][1] + 20, COL.ink, "center");
    pill(c, "Efficient", P[2][0], P[2][1] + 20, COL.ink, "center");
    // bars
    const B = prep($("pt-bars")), b = B.c, rows = [{ name: "This design", vb: r.vb, f3: r.f3, s: r.s, me: true }].concat(PRESETS.map(p => ({ ...p, s: sensFrom(p.vb, p.f3) })));
    const cols = ["Small box", "Deep bass", "Efficient"], lw = Math.min(190, B.w * 0.34), cw = (B.w - lw - 20) / 3, rh = Math.min(64, (B.h - 40) / rows.length);
    b.fillStyle = COL.muted; b.textAlign = "left"; cols.forEach((t, i) => b.fillText(t, lw + i * cw + 4, 16));
    rows.forEach((row, j) => {
      const y = 40 + j * rh, sc = this.scores(row.vb, row.f3, row.s);
      b.fillStyle = row.me ? COL.accent : COL.ink; b.font = row.me ? FONTB : FONT; b.textAlign = "left"; b.fillText(row.name, 4, y + rh * 0.35); b.font = FONT;
      sc.forEach((v, i) => { const x = lw + i * cw + 4, bw = (cw - 16) * Math.max(v, 0.02); b.fillStyle = "#222"; b.fillRect(x, y + rh * 0.2, cw - 16, rh * 0.32); b.fillStyle = row.me ? COL.accent : "#8a8a8a"; b.fillRect(x, y + rh * 0.2, bw, rh * 0.32); });
      b.fillStyle = COL.muted; b.fillText((row.vb < 10 ? row.vb.toFixed(1) : Math.round(row.vb)) + " L · " + Math.round(row.f3) + " Hz · " + row.s.toFixed(0) + " dB", lw + 4, y + rh * 0.75);
    });
  }
});
