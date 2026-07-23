// ═══════════════════════════════════════════════════════════════
//  Impedance Complex Plane
//  Module 5: Impedance plane trajectory and rendering
// ═══════════════════════════════════════════════════════════════

function computeImpedanceTrajectory() {
  const beta = omega0;
  const segments = [];

  const events = [];
  if (stubEnabled) events.push({ pos: stubPosition, type: 'stub' });
  if (indEnabled) events.push({ pos: indPosition, type: 'ind' });
  events.sort((a, b) => a.pos - b.pos);

  function pushArc(fromZ, dist, nratio) {
    const nsamp = Math.max(3, Math.round(150 * dist / L_total * (nratio || 1)));
    const samples = [];
    for (let j = 0; j <= nsamp; j++) {
      const d = dist * j / nsamp;
      samples.push(transformZAlongLine(fromZ, d, beta));
    }
    segments.push({ type: 'arc', samples });
  }

  let z = { re: loadR, im: loadX };
  let currentPos = 0;

  for (const evt of events) {
    const dist = (evt.pos - currentPos) * L_total;
    if (dist > 1e-10) {
      pushArc(z, dist, 1);
      z = transformZAlongLine(z, dist, beta);
    }
    if (evt.type === 'stub') {
      const zStub = computeStubInputZ(beta, stubLength, stubType);
      z = parallelZ(z, zStub);
    } else {
      z.im += beta * inductance; // series inductor
    }
    segments.push({ type: 'jump', z: { re: z.re, im: z.im } });
    currentPos = evt.pos;
  }

  const distFinal = (1 - currentPos) * L_total;
  if (distFinal > 1e-10) {
    pushArc(z, distFinal, 1);
    z = transformZAlongLine(z, distFinal, beta);
  }
  return { segments, zInput: z };
}

function renderImpedancePlane() {
  const ctx = impCtx;
  if (!ctx) return;
  const w = impW, h = impH;
  ctx.clearRect(0, 0, w, h);

  const ml = 52, mr = 22, mt = 26, mb = 38;
  const pw = w - ml - mr;  // plot width
  const ph = h - mt - mb;  // plot height

  const beta = omega0;
  const hasEvents = stubEnabled || indEnabled;

  // ── Gather impedance points for auto-range ──
  const allZ = [{ re: loadR, im: loadX }];
  const zTraj = computeImpedanceTrajectory();
  for (const seg of zTraj.segments) {
    if (seg.type === 'arc' && seg.samples) {
      for (const s of seg.samples) allZ.push(s);
    } else if (seg.type === 'jump' && seg.z) {
      allZ.push(seg.z);
    }
  }
  allZ.push(zTraj.zInput);

  // Full-sweep trajectory if no events
  if (!hasEvents) {
    const ns = 300;
    for (let j = 0; j <= ns; j++) {
      const d = L_total * j / ns;
      allZ.push(transformZAlongLine({ re: loadR, im: loadX }, d, beta));
    }
  }

  // ── Find range with padding ──
  const EPS = 1e-9;
  let rMin = Infinity, rMax = -Infinity, xMin = Infinity, xMax = -Infinity;
  for (const p of allZ) {
    if (!isFinite(p.re) || !isFinite(p.im)) continue;
    const rr = p.re, xx = p.im;
    if (rr + 1 < EPS) continue; // guard against absurdly negative
    rMin = Math.min(rMin, rr); rMax = Math.max(rMax, rr);
    xMin = Math.min(xMin, xx); xMax = Math.max(xMax, xx);
  }

  // Clamp R to non-negative floor
  rMin = Math.max(0, rMin);
  // Minimum range
  if (rMax - rMin < 2.0) { const c = (rMax + rMin) / 2; rMin = Math.max(0, c - 1.0); rMax = c + 1.0; }
  if (xMax - xMin < 3.0) { const c = (xMax + xMin) / 2; xMin = c - 1.5; xMax = c + 1.5; }
  // Pad
  const rPad = (rMax - rMin) * 0.15;
  const xPad = (xMax - xMin) * 0.15;
  rMin = Math.max(0, rMin - rPad);
  rMax = rMax + rPad;
  xMin = xMin - xPad;
  xMax = xMax + xPad;

  // Prevent degenerate range
  if (rMax - rMin < 0.5) { rMin = 0; rMax = 3; }
  if (xMax - xMin < 0.5) { xMin = -2; xMax = 2; }

  // ── Equal-scale (isotropic) mapping ──
  const rDataRange = rMax - rMin;
  const xDataRange = xMax - xMin;
  // Common scale: same pixel-per-unit for both axes
  const scale = Math.min(pw / rDataRange, ph / xDataRange);
  const rCenter = (rMin + rMax) / 2;
  const xCenter = (xMin + xMax) / 2;

  const toX = (r) => ml + pw / 2 + (r - rCenter) * scale;
  const toY = (x) => mt + ph / 2 - (x - xCenter) * scale;

  // Nice tick spacing
  function niceStep(range, targetTicks) {
    const rough = range / targetTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / mag;
    let step;
    if (norm < 1.5) step = 1;
    else if (norm < 3.5) step = 2;
    else if (norm < 7.5) step = 5;
    else step = 10;
    return step * mag;
  }
  const rStep = niceStep(rMax - rMin, 5);
  const xStep = niceStep(xMax - xMin, 6);

  const rTicks = [];
  for (let v = Math.ceil(rMin / rStep) * rStep; v <= rMax + 1e-9; v += rStep) rTicks.push(v);
  const xTicks = [];
  for (let v = Math.ceil(xMin / xStep) * xStep; v <= xMax + 1e-9; v += xStep) xTicks.push(v);

  // ── Clip grid to plot area ──
  ctx.save();
  ctx.beginPath();
  ctx.rect(ml, mt, pw, ph);
  ctx.clip();

  // ── Grid ──
  ctx.strokeStyle = 'rgba(40, 60, 120, 0.25)';
  ctx.lineWidth = 0.5;

  for (const r of rTicks) {
    const px = toX(r);
    if (px < ml - 1 || px > ml + pw + 1) continue;
    ctx.beginPath();
    ctx.moveTo(px, mt);
    ctx.lineTo(px, mt + ph);
    ctx.stroke();
  }
  for (const x of xTicks) {
    const py = toY(x);
    if (py < mt - 1 || py > mt + ph + 1) continue;
    ctx.beginPath();
    ctx.moveTo(ml, py);
    ctx.lineTo(ml + pw, py);
    ctx.stroke();
  }

  ctx.restore();

  // ── Zero-reactance axis (X=0) ──
  {
    const py = toY(0);
    if (py >= mt && py <= mt + ph) {
      ctx.strokeStyle = 'rgba(160, 180, 220, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ml, py);
      ctx.lineTo(ml + pw, py);
      ctx.stroke();
    }
  }
  // ── R=0 axis ──
  {
    const px = toX(0);
    if (px >= ml && px <= ml + pw) {
      ctx.strokeStyle = 'rgba(160, 180, 220, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, mt);
      ctx.lineTo(px, mt + ph);
      ctx.stroke();
    }
  }

  // ── Axes border ──
  ctx.strokeStyle = 'rgba(80, 110, 170, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(ml, mt, pw, ph);

  // ── Axis labels ──
  ctx.fillStyle = 'rgba(140, 170, 220, 0.5)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const r of rTicks) {
    const px = toX(r);
    if (px < ml || px > ml + pw) continue;
    ctx.fillText(r.toFixed(rStep < 1 ? 1 : 0), px, mt + ph + 6);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const x of xTicks) {
    if (Math.abs(x) < 1e-9) continue;
    const py = toY(x);
    if (py < mt || py > mt + ph) continue;
    ctx.fillText(x.toFixed(xStep < 1 ? 1 : 0), ml - 6, py);
  }

  // ── Axis titles ──
  ctx.fillStyle = 'rgba(120, 150, 210, 0.6)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('R (归一化电阻)', ml + pw / 2, mt + ph + 22);
  ctx.save();
  ctx.translate(14, mt + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('X (归一化电抗)', 0, 0);
  ctx.restore();

  // ── Origin / matched-point marker ──
  const mPx = toX(1), mPy = toY(0);
  ctx.strokeStyle = 'rgba(80, 255, 120, 0.3)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(mPx - 5, mPy); ctx.lineTo(mPx + 5, mPy);
  ctx.moveTo(mPx, mPy - 5); ctx.lineTo(mPx, mPy + 5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(80, 255, 120, 0.25)';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('匹配点 (1,0)', mPx + 7, mPy - 2);

  // ── Trajectory arc ──
  const arcColors = [
    'rgba(0, 200, 255, 0.6)',
    'rgba(100, 255, 150, 0.6)',
    'rgba(255, 200, 80, 0.6)',
  ];
  let colorIdx = 0;
  for (const seg of zTraj.segments) {
    if (seg.type === 'arc' && seg.samples.length > 1) {
      const samples = seg.samples;
      ctx.beginPath();
      let started = false;
      for (const s of samples) {
        if (!isFinite(s.re) || !isFinite(s.im)) continue;
        const px = toX(Math.max(0, s.re));
        const py = toY(s.im);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      if (started) {
        ctx.strokeStyle = arcColors[colorIdx % 3];
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(0, 180, 224, 0.3)';
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      colorIdx++;
    } else if (seg.type === 'jump') {
      const jx = toX(Math.max(0, seg.z.re));
      const jy = toY(seg.z.im);
      // Jump marker
      ctx.beginPath();
      ctx.arc(jx, jy, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 238, 136, 0.6)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(jx, jy, 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 238, 136, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // ── Load impedance point ──
  const loadPx = toX(Math.max(0, loadR));
  const loadPy = toY(loadX);
  ctx.shadowBlur = 16;
  ctx.shadowColor = 'rgba(255, 80, 180, 0.7)';
  ctx.beginPath();
  ctx.arc(loadPx, loadPy, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff44aa';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 100, 190, 0.7)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('z_L (' + loadR.toFixed(2) + (loadX >= 0 ? '+' : '') + 'j' + loadX.toFixed(2) + ')', loadPx + 9, loadPy - 2);

  // ── Input impedance point ──
  const zIn = zTraj.zInput;
  const inPx = toX(Math.max(0, zIn.re));
  const inPy = toY(zIn.im);
  ctx.shadowBlur = 14;
  ctx.shadowColor = 'rgba(255, 160, 80, 0.7)';
  ctx.beginPath();
  ctx.arc(inPx, inPy, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff8c42';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 160, 80, 0.7)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('z_in (' + zIn.re.toFixed(2) + (zIn.im >= 0 ? '+' : '') + 'j' + zIn.im.toFixed(2) + ')', inPx + 9, inPy + 2);

  // ── Annotations ──
  ctx.fillStyle = 'rgba(220, 235, 255, 0.6)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const annX = ml + 6;
  const annY = mt + 6;
  const gamma = hasEvents ? computeOverallGamma() : computeGammaParams();
  ctx.fillText('Γ = ' + gamma.mag.toFixed(3) + ' ∠ ' + gamma.phase.toFixed(1) + '°', annX, annY);
  const swrVal = gamma.mag > 0.001 ? (1 + gamma.mag) / (1 - gamma.mag) : 1;
  ctx.fillText('VSWR = ' + swrVal.toFixed(2), annX, annY + 16);
}
