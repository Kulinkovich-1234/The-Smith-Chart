// ═══════════════════════════════════════════════════════════════
//  Reflection Coefficient Helpers + Smith Chart
//  Module 4: Smith chart math and rendering
// ═══════════════════════════════════════════════════════════════

// ── Reflection Coefficient Helpers ──

/**
 * Compute reflection coefficient from load impedance
 */
function computeGammaParams() {
  const zL_re = loadR;
  const zL_im = loadX;
  const denom = (zL_re + 1) * (zL_re + 1) + zL_im * zL_im;
  const gamma_re = (zL_re * zL_re + zL_im * zL_im - 1) / denom;
  const gamma_im = (2 * zL_im) / denom;
  const mag = Math.sqrt(gamma_re * gamma_re + gamma_im * gamma_im);
  const phase = Math.atan2(gamma_im, gamma_re) * 180 / Math.PI;
  const rl = mag > 1e-10 ? -20 * Math.log10(mag) : 100;
  const swr = mag > 1e-10 ? (1 + mag) / (1 - mag) : 1;

  return { re: gamma_re, im: gamma_im, mag, phase, rl, swr, z: { re: zL_re, im: zL_im }, z_re: zL_re, z_im: zL_im };
}

// ── Smith Chart — Multi-segment helpers ──

function z2gamma(z) {
  const denom = (z.re + 1) * (z.re + 1) + z.im * z.im;
  if (denom < 1e-20) return { re: 1, im: 0 };
  return {
    re: (z.re * z.re + z.im * z.im - 1) / denom,
    im: (2 * z.im) / denom
  };
}

function gamma2z(g) {
  const denom = (1 - g.re) * (1 - g.re) + g.im * g.im;
  if (denom < 1e-20) return { re: 1e10, im: 0 };
  return {
    re: (1 - g.re * g.re - g.im * g.im) / denom,
    im: (2 * g.im) / denom
  };
}

function transformZAlongLine(z, dist, beta) {
  const g0 = z2gamma(z);
  const theta = -2 * beta * dist;
  const gd = {
    re: g0.re * Math.cos(theta) - g0.im * Math.sin(theta),
    im: g0.re * Math.sin(theta) + g0.im * Math.cos(theta)
  };
  return gamma2z(gd);
}

function parallelZ(z1, z2) {
  // Z_parallel = (Z1 * Z2) / (Z1 + Z2)
  const denom_re = z1.re + z2.re;
  const denom_im = z1.im + z2.im;
  const denom_mag2 = denom_re * denom_re + denom_im * denom_im;
  if (denom_mag2 < 1e-20) return { re: 1e10, im: 0 };
  const num_re = z1.re * z2.re - z1.im * z2.im;
  const num_im = z1.re * z2.im + z1.im * z2.re;
  return {
    re: (num_re * denom_re + num_im * denom_im) / denom_mag2,
    im: (num_im * denom_re - num_re * denom_im) / denom_mag2
  };
}

function computeStubInputZ(beta, length, type) {
  const bl = beta * length;
  if (type === 'short') {
    return { re: 0, im: Math.tan(bl) };
  } else {
    const ct = 1 / Math.tan(bl); // cot
    return { re: 0, im: -ct };
  }
}

/**
 * Generate a connecting arc between the two sides of a stub junction.
 * The stub adds a shunt susceptance, so the admittance moves along a
 * constant-conductance path: Y(t) = Y_before + t·Y_stub, t ∈ [0,1].
 * Each step is converted back to impedance → Gamma-space.
 */
function generateStubConnectorArc(zIn, zStub) {
  const denomIn = zIn.re * zIn.re + zIn.im * zIn.im;
  if (denomIn < 1e-20) return null;
  // Admittance before stub
  const yIn_re = zIn.re / denomIn;
  const yIn_im = -zIn.im / denomIn;
  // Stub admittance (purely susceptive)
  if (Math.abs(zStub.im) < 1e-10) return null;
  const yStub_im = -1 / zStub.im;

  const nsamp = 40;
  const pts = [];
  for (let j = 0; j <= nsamp; j++) {
    const t = j / nsamp;
    const y_re = yIn_re;                // constant conductance
    const y_im = yIn_im + t * yStub_im; // swept susceptance
    const denom = y_re * y_re + y_im * y_im;
    if (denom < 1e-20) {
      pts.push({ re: -1, im: 0 });
    } else {
      const z_re = y_re / denom;
      const z_im = -y_im / denom;
      pts.push(z2gamma({ re: z_re, im: z_im }));
    }
  }
  return pts;
}

/**
 * Generate a connecting arc between the two sides of a series inductor.
 * The inductor adds a series reactance, so the impedance moves along a
 * constant-resistance path: Z(t) = Z_before + j·t·X_L, t ∈ [0,1].
 * Each step is converted to Gamma-space.
 */
function generateInductorConnectorArc(zIn, indReactance) {
  const nsamp = 40;
  const pts = [];
  for (let j = 0; j <= nsamp; j++) {
    const t = j / nsamp;
    const z_re = zIn.re;                 // constant resistance
    const z_im = zIn.im + t * indReactance; // swept reactance
    pts.push(z2gamma({ re: z_re, im: Math.abs(z_im) < 1e-15 ? 0 : z_im }));
  }
  return pts;
}

/**
 * Compute overall input Gamma considering stub/inductor events
 */
function computeOverallGamma() {
  const beta = omega0;

  // Events sorted from load (pos=0) to source (pos=1)
  const events = [];
  if (stubEnabled) events.push({ pos: stubPosition, type: 'stub' });
  if (indEnabled) events.push({ pos: indPosition, type: 'ind' });
  events.sort((a, b) => a.pos - b.pos); // ascending: load first

  let z = { re: loadR, im: loadX };
  let currentPos = 0.0; // start at load (pos=0)

  for (const evt of events) {
    const dist = (evt.pos - currentPos) * L_total; // toward source
    if (dist > 1e-10) {
      z = transformZAlongLine(z, dist, beta);
    }
    if (evt.type === 'stub') {
      const zStub = computeStubInputZ(beta, stubLength, stubType);
      z = parallelZ(z, zStub);
    } else if (evt.type === 'ind') {
      z.im += beta * inductance; // jωL series
    }
    currentPos = evt.pos;
  }

  // Final segment to source
  const dist = (1 - currentPos) * L_total;
  if (dist > 1e-10) {
    z = transformZAlongLine(z, dist, beta);
  }

  const g = z2gamma(z);
  const mag = Math.sqrt(g.re * g.re + g.im * g.im);
  const phase = Math.atan2(g.im, g.re) * 180 / Math.PI;
  const rl = mag > 1e-10 ? -20 * Math.log10(mag) : 100;
  const swr = mag > 1e-10 ? (1 + mag) / (1 - mag) : 1;

  return { re: g.re, im: g.im, mag, phase, rl, swr, z };
}

/**
 * Compute a single continuous curve for the Smith chart,
 * plus annotated key points along the path (load, stub junction,
 * inductor left/right pins, input).
 *
 * Returns:
 *   { arcs: [[{re,im}, ...], ...],   // each arc is a continuous path in Γ-space
 *     keyPoints: [{type, gamma, z, label, color}, ...],
 *     stubConnectors: [[{re,im}, ...], ...],  // constant-conductance arcs at stub junctions
 *     indConnectors: [[{re,im}, ...], ...] }  // constant-resistance arcs at inductors
 *
 * Key point types: 'load', 'stubRight', 'stubLeft', 'indRight', 'indLeft', 'input'
 */
function computeSmithCurve() {
  const beta = omega0;

  // Events sorted from load (pos=0) to source (pos=1)
  const events = [];
  if (stubEnabled) events.push({ pos: stubPosition, type: 'stub' });
  if (indEnabled) events.push({ pos: indPosition, type: 'ind' });
  events.sort((a, b) => a.pos - b.pos);

  const arcs = [];
  const keyPoints = [];
  const stubConnectors = [];
  const indConnectors = [];

  let z = { re: loadR, im: loadX };
  let currentPos = 0;

  // ── Load point (always present) ──
  keyPoints.push({ type: 'load', gamma: z2gamma(z), z: { ...z }, label: t('Z_L (负载)', 'Z_L (Load)'), color: '#ff44aa' });

  // Walk from load toward source through each event
  for (const evt of events) {
    const dist = (evt.pos - currentPos) * L_total;
    if (dist > 1e-10) {
      // Generate arc for this transmission-line segment
      const nsamp = Math.max(2, Math.round(300 * dist / L_total));
      const pts = [];
      const g0 = z2gamma(z);
      for (let j = 0; j <= nsamp; j++) {
        const d = dist * j / nsamp;
        const theta = -2 * beta * d;
        pts.push({
          re: g0.re * Math.cos(theta) - g0.im * Math.sin(theta),
          im: g0.re * Math.sin(theta) + g0.im * Math.cos(theta)
        });
      }
      arcs.push(pts);
      z = transformZAlongLine(z, dist, beta);
    }

    // Apply event and record key point
    if (evt.type === 'stub') {
      const zStub = computeStubInputZ(beta, stubLength, stubType);

      // ── Right side (load side) of stub junction ──
      keyPoints.push({ type: 'stubRight', gamma: z2gamma(z), z: { ...z }, label: t('短截线(右)', 'Stub (R)'), color: '#00c896' });

      // ── Connecting arc (constant-conductance path through stub) ──
      const connArc = generateStubConnectorArc(z, zStub);
      if (connArc) stubConnectors.push(connArc);

      // ── Apply shunt stub ──
      z = parallelZ(z, zStub);

      // ── Left side (source side) of stub junction ──
      keyPoints.push({ type: 'stubLeft', gamma: z2gamma(z), z: { ...z }, label: t('短截线(左)', 'Stub (L)'), color: '#00c896' });
    } else if (evt.type === 'ind') {
      // Right pin (load side) — before adding series inductor
      keyPoints.push({ type: 'indRight', gamma: z2gamma(z), z: { ...z }, label: t('L (右)', 'L (R)'), color: '#ffb432' });

      // ── Inductor connecting arc (constant-resistance path) ──
      const indReactance = beta * inductance;
      const connArc = generateInductorConnectorArc(z, indReactance);
      if (connArc) indConnectors.push(connArc);

      // Apply series inductor
      z.im += indReactance;
      // Left pin (source side) — after adding inductor
      keyPoints.push({ type: 'indLeft', gamma: z2gamma(z), z: { ...z }, label: t('L (左)', 'L (L)'), color: '#ffb432' });
    }

    currentPos = evt.pos;
  }

  // Final segment to source
  const distFinal = (1 - currentPos) * L_total;
  if (distFinal > 1e-10) {
    const nsamp = Math.max(2, Math.round(300 * distFinal / L_total));
    const pts = [];
    const g0 = z2gamma(z);
    for (let j = 0; j <= nsamp; j++) {
      const d = distFinal * j / nsamp;
      const theta = -2 * beta * d;
      pts.push({
        re: g0.re * Math.cos(theta) - g0.im * Math.sin(theta),
        im: g0.re * Math.sin(theta) + g0.im * Math.cos(theta)
      });
    }
    arcs.push(pts);
    z = transformZAlongLine(z, distFinal, beta);
  }

  // ── Input point (always present) ──
  keyPoints.push({ type: 'input', gamma: z2gamma(z), z: { ...z }, label: t('Z_in (源)', 'Z_in (Source)'), color: '#ff8c42' });

  return { arcs, keyPoints, stubConnectors, indConnectors };
}

function renderSmith() {
  const ctx = smithCtx;
  const w = smithW, h = smithH;
  ctx.clearRect(0, 0, w, h);

  const margin = 10;
  const size = Math.min(w - 2 * margin, h - 2 * margin);
  const cx = w / 2;
  const cy = h / 2;
  const R = size * 0.44;

  const beta = omega0; // c0 = 1

  // Helper: Gamma-space to pixel
    const g2p = (gr, gi) => [cx + gr * R, cy - gi * R];

  // ── 1. Unit circle ──
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0, 180, 224, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();

    // ── 2. Impedance grid ──
  // Multi-level: each [0~L]x[-L~L] draws 8x8 grid clipped to bounds
  // (per-region clip, params N_g=8,S_e=6 keep it fast)
  const N_g=8;
  const regions=[
    {r:0.25,x:0.25},{r:0.5,x:0.5},{r:1,x:1},
    {r:2,x:2},{r:4,x:4},{r:8,x:8},
  ];
  function z2g_c(r,x){const d=(r+1)*(r+1)+x*x;return[(r*r+x*x-1)/d,2*x/d];}
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx,cy,R,0,Math.PI*2);
  ctx.clip();
  const S_e=6;
  for(const reg of regions){
    ctx.save();
    ctx.beginPath();
    const L=reg.r;
    const[g0r,g0i]=z2g_c(0,-L);
    const[sx,sy]=g2p(smithZMode?g0r:-g0r,smithZMode?g0i:-g0i);
    ctx.moveTo(sx,sy);
    for(let i=1;i<=S_e;i++){const[gr,gi]=z2g_c(L*i/S_e,-L);const[px,py]=g2p(smithZMode?gr:-gr,smithZMode?gi:-gi);ctx.lineTo(px,py);}
    for(let i=1;i<=S_e;i++){const[gr,gi]=z2g_c(L,-L+2*L*i/S_e);const[px,py]=g2p(smithZMode?gr:-gr,smithZMode?gi:-gi);ctx.lineTo(px,py);}
    for(let i=1;i<=S_e;i++){const[gr,gi]=z2g_c(L*(S_e-i)/S_e,L);const[px,py]=g2p(smithZMode?gr:-gr,smithZMode?gi:-gi);ctx.lineTo(px,py);}
    for(let i=1;i<=S_e;i++){const[gr,gi]=z2g_c(0,L-2*L*i/S_e);const[px,py]=g2p(smithZMode?gr:-gr,smithZMode?gi:-gi);ctx.lineTo(px,py);}
    ctx.closePath();
    ctx.clip();
    ctx.lineWidth=0.7;
    for(let i=1;i<=N_g;i++){
      const rv=reg.r*i/N_g,ct=rv/(1+rv),rd=1/(1+rv);
      const[px,py]=g2p(smithZMode?ct:-ct,0);
      ctx.beginPath();ctx.arc(px,py,rd*R,0,Math.PI*2);
      ctx.strokeStyle=Math.abs(rv-1)<0.01?"rgba(255,255,255,0.50)":"rgba(200,210,240,0.35)";
      ctx.stroke();
    }
    for(let i=-N_g;i<=N_g;i++){
      if(i===0)continue;
      const xv=reg.x*i/N_g,ct=1/xv,rd=1/Math.abs(xv);
      const[px,py]=g2p(smithZMode?1:-1,smithZMode?ct:-ct);
      ctx.beginPath();ctx.arc(px,py,rd*R,0,Math.PI*2);
      ctx.strokeStyle="rgba(200,200,230,0.35)";ctx.stroke();
    }
    ctx.restore();
  }
  // Real axis
  ctx.lineWidth=0.7;ctx.beginPath();
  ctx.moveTo(g2p(-1,0)[0],cy);ctx.lineTo(g2p(1,0)[0],cy);
  ctx.strokeStyle="rgba(220,220,240,0.40)";ctx.stroke();
  ctx.restore();  // Real axis (drawn globally)  // Real axis (drawn globally, not per-region)
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(g2p(-1, 0)[0], cy);
  ctx.lineTo(g2p(1, 0)[0], cy);
  ctx.strokeStyle = 'rgba(220, 220, 240, 0.40)';
  ctx.stroke();

  ctx.restore();

  // ── 3. Single continuous Gamma trajectory (unified curve) ──
  const curveData = computeSmithCurve();
  const keyPoints = curveData.keyPoints;
  const lastKP = keyPoints[keyPoints.length - 1];
  const gammaInput = { re: lastKP.gamma.re, im: lastKP.gamma.im,
    mag: Math.sqrt(lastKP.gamma.re * lastKP.gamma.re + lastKP.gamma.im * lastKP.gamma.im) };

  // Draw all arcs as a single continuous curve with uniform style
  for (const arcPts of curveData.arcs) {
    if (arcPts.length < 2) continue;
    ctx.beginPath();
    const [px0, py0] = g2p(arcPts[0].re, arcPts[0].im);
    ctx.moveTo(px0, py0);
    for (let j = 1; j < arcPts.length; j++) {
      const [px, py] = g2p(arcPts[j].re, arcPts[j].im);
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(0, 180, 224, 0.25)';
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // ── 4. Stub connecting arcs (constant-conductance paths) ──
  for (const connPts of (curveData.stubConnectors || [])) {
    if (!connPts || connPts.length < 2) continue;
    ctx.beginPath();
    const [px0, py0] = g2p(connPts[0].re, connPts[0].im);
    ctx.moveTo(px0, py0);
    for (let j = 1; j < connPts.length; j++) {
      const [px, py] = g2p(connPts[j].re, connPts[j].im);
      ctx.lineTo(px, py);
    }
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(0, 200, 150, 0.45)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(0, 200, 150, 0.2)';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
  }

  // ── 5. Inductor connecting arcs (constant-resistance paths) ──
  for (const connPts of (curveData.indConnectors || [])) {
    if (!connPts || connPts.length < 2) continue;
    ctx.beginPath();
    const [px0, py0] = g2p(connPts[0].re, connPts[0].im);
    ctx.moveTo(px0, py0);
    for (let j = 1; j < connPts.length; j++) {
      const [px, py] = g2p(connPts[j].re, connPts[j].im);
      ctx.lineTo(px, py);
    }
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = 'rgba(255, 180, 50, 0.4)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(255, 180, 50, 0.2)';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
  }

  // ── 6. SWR circle (using overall |Γ|) ──
  if (gammaInput.mag > 0.005) {
    ctx.beginPath();
    ctx.arc(cx, cy, gammaInput.mag * R, 0, Math.PI * 2);
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(255, 200, 100, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // ── 7. Key point markers (load, stub, inductor pins, input) ──
  for (const kp of keyPoints) {
    const [px, py] = g2p(kp.gamma.re, kp.gamma.im);
    const mag = Math.sqrt(kp.gamma.re * kp.gamma.re + kp.gamma.im * kp.gamma.im);
    if (mag < 0.005 && kp.type !== 'input') continue; // skip collapsed points

    // Glow
    ctx.shadowBlur = 14;
    ctx.shadowColor = kp.color;
    // Filled marker
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = kp.color;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Label
    ctx.fillStyle = kp.color;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const lbl = smithZMode ? kp.label : kp.label.replace('Z','Y').replace('z','y');
    ctx.fillText(lbl, px + 10, py - 2);

    // Impedance (or admittance) value
    ctx.fillStyle = 'rgba(200, 215, 255, 0.5)';
    ctx.font = '9px sans-serif';
    ctx.textBaseline = 'top';
    let valStr;
    if (smithZMode) {
      valStr = kp.z.re.toFixed(2) + (kp.z.im >= 0 ? '+j' : '-j') + Math.abs(kp.z.im).toFixed(2);
    } else {
      const d = kp.z.re * kp.z.re + kp.z.im * kp.z.im;
      const g = d > 1e-20 ? kp.z.re / d : 99;
      const b = d > 1e-20 ? -kp.z.im / d : 99;
      valStr = g.toFixed(2) + (b >= 0 ? '+j' : '-j') + Math.abs(b).toFixed(2);
    }
    ctx.fillText(valStr, px + 10, py + 4);
  }

  // Key reference points (short, open, match) — same labels in both Z and Y modes
  const refPts = [
    { gr: -1, gi: 0, label: t('短路', 'Short'), color: 'rgba(255,80,80,0.4)' },
    { gr: 1, gi: 0, label: t('开路', 'Open'), color: 'rgba(80,255,80,0.4)' },
    { gr: 0, gi: 0, label: t('匹配', 'Match'), color: 'rgba(255,255,100,0.4)' },
  ];
  for (const pt of refPts) {
    const [px, py] = g2p(pt.gr, pt.gi);
    ctx.fillStyle = pt.color;
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(pt.label, px, py + 8);
  }

  // ── 8. Annotations ──
  const annX = margin + 8;
  const annY = margin + 16;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '11px sans-serif';
  ctx.fillStyle = 'rgba(220, 235, 255, 0.7)';

  // Γ_in from last key point
  const gIn = keyPoints[keyPoints.length - 1].gamma;
  const gInMag = Math.sqrt(gIn.re * gIn.re + gIn.im * gIn.im);
  const gInPhase = Math.atan2(gIn.im, gIn.re) * 180 / Math.PI;

  // Γ_L from first key point
  const gLoadKP = keyPoints[0].gamma;
  const gLoadMag = Math.sqrt(gLoadKP.re * gLoadKP.re + gLoadKP.im * gLoadKP.im);
  const gLoadPhase = Math.atan2(gLoadKP.im, gLoadKP.re) * 180 / Math.PI;

  ctx.fillText('Γ_in = ' + gInMag.toFixed(3) + ' ∠ ' + gInPhase.toFixed(1) + '°', annX, annY);
  ctx.fillText('Γ_L = ' + gLoadMag.toFixed(3) + ' ∠ ' + gLoadPhase.toFixed(1) + '°', annX, annY + 16);
  if (smithZMode) {
    ctx.fillText('z_L = ' + loadR.toFixed(2) + (loadX >= 0 ? ' + j' : ' - j') + Math.abs(loadX).toFixed(2), annX, annY + 32);
  } else {
    const d = loadR * loadR + loadX * loadX;
    const g = d > 1e-20 ? loadR / d : 99;
    const b = d > 1e-20 ? -loadX / d : 99;
    ctx.fillText('y_L = ' + g.toFixed(2) + (b >= 0 ? ' + j' : ' - j') + Math.abs(b).toFixed(2), annX, annY + 32);
  }

  const rlGamma = gInMag;
  let rlText;
  if (rlGamma < 1e-4) {
    rlText = 'RL = ∞ dB';
  } else {
    rlText = 'RL = ' + (-20 * Math.log10(rlGamma)).toFixed(1) + ' dB';
  }
  ctx.fillText(rlText, annX, annY + 48);

  const swrVal = rlGamma > 0.001 ? (1 + rlGamma) / (1 - rlGamma) : 1;
  ctx.fillText('VSWR = ' + swrVal.toFixed(2), annX, annY + 64);

  // Center crosshair
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy);
  ctx.lineTo(cx + 4, cy);
  ctx.moveTo(cx, cy - 4);
  ctx.lineTo(cx, cy + 4);
  ctx.strokeStyle = 'rgba(120, 150, 200, 0.15)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
}
