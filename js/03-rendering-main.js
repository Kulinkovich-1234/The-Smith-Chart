// ═══════════════════════════════════════════════════════════════
//  Rendering — Main Canvas (Wave visualization)
//  Module 3: Main wave canvas renderer and layout calculator
// ═══════════════════════════════════════════════════════════════

function resizeLayout() {
  const dpr = window.devicePixelRatio || 1;
  mainDpr = dpr;

  // ── Main canvas (shorter) ──
  const mainRect = mainCanvas.parentElement.getBoundingClientRect();
  const mw = mainRect.width;
  const mh = Math.max(200, Math.min(280, mw * 0.45));
  mainCanvas.width  = mw * dpr;
  mainCanvas.height = mh * dpr;
  mainCanvas.style.width  = mw + 'px';
  mainCanvas.style.height = mh + 'px';
  mainCtx = mainCanvas.getContext('2d');
  mainCtx.scale(dpr, dpr);
  mainW = mw;
  mainH = mh;

  // ── Smith canvas (taller) ──
  const smithRect = smithCanvas.parentElement.getBoundingClientRect();
  const sw = smithRect.width;
  const mhChart = Math.max(300, Math.min(480, mw * 0.6));
  smithCanvas.width  = sw * dpr;
  smithCanvas.height = mhChart * dpr;
  smithCanvas.style.width  = sw + 'px';
  smithCanvas.style.height = mhChart + 'px';
  smithCtx = smithCanvas.getContext('2d');
  smithCtx.scale(dpr, dpr);
  smithW = sw;
  smithH = mhChart;

  // ── Impedance plane canvas (same height as Smith) ──
  const impRect = impedanceCanvas.parentElement.getBoundingClientRect();
  const iw = impRect.width;
  impedanceCanvas.width  = iw * dpr;
  impedanceCanvas.height = mhChart * dpr;
  impedanceCanvas.style.width  = iw + 'px';
  impedanceCanvas.style.height = mhChart + 'px';
  impCtx = impedanceCanvas.getContext('2d');
  impCtx.scale(dpr, dpr);
  impW = iw;
  impH = mhChart;

  // ── Offscreen trace canvas ──
  if (!traceCanvas) {
    traceCanvas = document.createElement('canvas');
    traceCtx = traceCanvas.getContext('2d');
  }
  traceCanvas.width = mw * dpr;
  traceCanvas.height = mh * dpr;
  traceCanvas.style.width = mw + 'px';
  traceCanvas.style.height = mh + 'px';
  traceCtx.scale(dpr, dpr);
}

function renderMain() {
  const ctx = mainCtx;
  const w = mainW, h = mainH;
  ctx.clearRect(0, 0, w, h);

  const marginX = 30;
  const spacing = (w - 2 * marginX) / (N - 1);
  const centerY = h * 0.50;

  const scale = isTransverse ? RENDER_SCALE_T : RENDER_SCALE_L;

  // Compute screen positions
  const screenX = new Float64Array(N);
  const screenY = new Float64Array(N);

  for (let i = 0; i < N; i++) {
    const eqX = marginX + i * spacing;
    const disp = V[i] * scale;
    if (isTransverse) {
      screenX[i] = eqX;
      screenY[i] = centerY + disp;
    } else {
      screenX[i] = eqX + disp;
      screenY[i] = centerY;
    }
  }

  // ── Equilibrium reference line ──
  if (isTransverse) {
    ctx.beginPath();
    ctx.moveTo(marginX - 5, centerY);
    ctx.lineTo(w - marginX + 5, centerY);
    ctx.strokeStyle = 'rgba(40, 60, 120, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    for (let i = 0; i < N; i += 10) {
      const eqX = marginX + i * spacing;
      ctx.beginPath();
      ctx.arc(eqX, centerY, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(40, 60, 120, 0.2)';
      ctx.fill();
    }
  }

  // ── Trace overlay (blit offscreen canvas) ──
  if (traceCtx && traceData.length > 0) {
    ctx.drawImage(traceCanvas, 0, 0, mainW, mainH);
  }

  // ── Voltage waveform ──
  if (isTransverse) {
    // Draw the envelope curve
    ctx.beginPath();
    ctx.moveTo(screenX[0], screenY[0]);
    for (let i = 1; i < N; i++) {
      const mx = (screenX[i - 1] + screenX[i]) / 2;
      ctx.quadraticCurveTo(screenX[i - 1], screenY[i - 1], mx, (screenY[i - 1] + screenY[i]) / 2);
    }
    ctx.lineTo(screenX[N - 1], screenY[N - 1]);

    // Glow line
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(0, 180, 224, 0.35)';
    ctx.strokeStyle = 'rgba(0, 180, 224, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Fill below the curve
    ctx.lineTo(screenX[N - 1], centerY);
    ctx.lineTo(screenX[0], centerY);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, centerY - scale, 0, centerY + scale);
    grad.addColorStop(0, 'rgba(0, 180, 224, 0.06)');
    grad.addColorStop(0.5, 'rgba(0, 180, 224, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();
  } else {
    // Longitudinal: color bonds by voltage
    ctx.lineWidth = 1;
    for (let i = 0; i < N - 1; i++) {
      const ax = screenX[i], ay = screenY[i];
      const bx = screenX[i + 1], by = screenY[i + 1];
      const v_avg = (V[i] + V[i + 1]) / 2;
      const intensity = Math.min(1, Math.abs(v_avg) * 3);
      let r, g, b, a;
      if (v_avg > 0) {
        r = 180 + 70 * intensity; g = 100 - 40 * intensity; b = 40 + 10 * intensity;
      } else {
        r = 30; g = 80 + 120 * intensity; b = 200 + 55 * intensity;
      }
      a = 0.3 + 0.5 * intensity;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
      ctx.lineWidth = 1.5 + 1.0 * intensity;
      ctx.stroke();
    }
  }

  // ── Draw node dots (every 20th) ──
  for (let i = 0; i < N; i += 20) {
    const x = screenX[i], y = screenY[i];
    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(0, 180, 224, 0.3)';
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 200, 240, 0.5)';
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // ── Stub transmission line (full UI) ──
  if (stubEnabled && N_stub > 1) {
    const stubX = marginX + k_stub * spacing;
    const stubY = centerY + 52;  // below the main line
    const stubLenPx = (w - 2 * marginX) * 0.18;
    const stubScale = isTransverse ? RENDER_SCALE_T * 0.3 : RENDER_SCALE_L * 0.5;

    // ── T-junction vertical connector ──
    ctx.beginPath();
    ctx.moveTo(stubX, centerY);
    ctx.lineTo(stubX, stubY - 4);
    ctx.strokeStyle = 'rgba(0, 200, 150, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ── Compute stub screen positions ──
    const sX = new Float64Array(N_stub);
    const sY = new Float64Array(N_stub);
    for (let i = 0; i < N_stub; i++) {
      const frac = i / (N_stub - 1);
      const disp = V_stub[i] * stubScale;
      if (isTransverse) {
        sX[i] = stubX + frac * stubLenPx;
        sY[i] = stubY + disp;
      } else {
        sX[i] = stubX + frac * stubLenPx + disp;
        sY[i] = stubY;
      }
    }

    // ── Reference line ──
    if (isTransverse) {
      ctx.beginPath();
      ctx.moveTo(stubX, stubY);
      ctx.lineTo(stubX + stubLenPx + 5, stubY);
      ctx.strokeStyle = 'rgba(0, 120, 80, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      for (let i = 0; i < N_stub; i += 5) {
        const ex = stubX + (i / (N_stub - 1)) * stubLenPx;
        ctx.beginPath();
        ctx.arc(ex, stubY, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 120, 80, 0.15)';
        ctx.fill();
      }
    }

    // ── Stub voltage waveform ──
    if (isTransverse) {
      // Envelope curve (transverse)
      ctx.beginPath();
      ctx.moveTo(sX[0], sY[0]);
      for (let i = 1; i < N_stub; i++) {
        const mx = (sX[i - 1] + sX[i]) / 2;
        ctx.quadraticCurveTo(sX[i - 1], sY[i - 1], mx, (sY[i - 1] + sY[i]) / 2);
      }
      ctx.lineTo(sX[N_stub - 1], sY[N_stub - 1]);
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0, 200, 150, 0.3)';
      ctx.strokeStyle = 'rgba(0, 200, 150, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Fill below
      ctx.lineTo(sX[N_stub - 1], stubY);
      ctx.lineTo(sX[0], stubY);
      ctx.closePath();
      const sgrad = ctx.createLinearGradient(0, stubY - stubScale, 0, stubY + stubScale);
      sgrad.addColorStop(0, 'rgba(0, 200, 150, 0.05)');
      sgrad.addColorStop(0.5, 'rgba(0, 200, 150, 0.01)');
      ctx.fillStyle = sgrad;
      ctx.fill();
    } else {
      // Longitudinal: color-coded bonds
      for (let i = 0; i < N_stub - 1; i++) {
        const ax = sX[i], ay = sY[i];
        const bx = sX[i + 1], by = sY[i + 1];
        const v_avg = (V_stub[i] + V_stub[i + 1]) / 2;
        const intensity = Math.min(1, Math.abs(v_avg) * 3);
        let r, g, b, a;
        if (v_avg > 0) {
          r = 180 + 70 * intensity; g = 100 - 40 * intensity; b = 40 + 10 * intensity;
        } else {
          r = 30; g = 80 + 120 * intensity; b = 200 + 55 * intensity;
        }
        a = 0.25 + 0.4 * intensity;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
        ctx.lineWidth = 1.5 + 0.8 * intensity;
        ctx.stroke();
      }
    }

    // ── Node dots (every 5th) ──
    for (let i = 0; i < N_stub; i += 5) {
      ctx.shadowBlur = 4;
      ctx.shadowColor = 'rgba(0, 200, 150, 0.25)';
      ctx.beginPath();
      ctx.arc(sX[i], sY[i], 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 200, 150, 0.4)';
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // ── Stub end marker ──
    const endX = sX[N_stub - 1];
    const endY = sY[N_stub - 1];
    if (stubType === 'short') {
      ctx.beginPath();
      ctx.moveTo(endX, endY - 6);
      ctx.lineTo(endX, endY + 6);
      ctx.strokeStyle = 'rgba(0, 200, 150, 0.6)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(endX, endY, 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 200, 150, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // ── T-junction dot ──
    ctx.beginPath();
    ctx.arc(stubX, centerY, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 200, 150, 0.5)';
    ctx.fill();

    // ── Label ──
    ctx.fillStyle = 'rgba(0, 200, 150, 0.3)';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('短截线 (' + (stubType === 'short' ? '短路' : '开路') + ')',
      stubX + stubLenPx * 0.5, stubY + 8);

    // ── Direction label ──
    ctx.fillStyle = 'rgba(0, 200, 150, 0.15)';
    ctx.font = '8px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Stub →', stubX + stubLenPx + 4, stubY - 2);
  }

  // ── Series inductor symbol ──
  if (indEnabled) {
    const indSegX = marginX + k_ind * spacing + spacing / 2;
    const indY = centerY;
    const halfW = 6;

    // Vertical markers at inductor position on the reference line
    ctx.beginPath();
    ctx.moveTo(indSegX, centerY - 8);
    ctx.lineTo(indSegX, centerY - 3);
    ctx.moveTo(indSegX, centerY + 3);
    ctx.lineTo(indSegX, centerY + 8);
    ctx.strokeStyle = 'rgba(255, 180, 50, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Zigzag symbol
    const zig = [
      { x: indSegX - halfW, y: indY - 10 },
      { x: indSegX - halfW * 0.5, y: indY - 3 },
      { x: indSegX, y: indY - 10 },
      { x: indSegX + halfW * 0.5, y: indY - 3 },
      { x: indSegX + halfW, y: indY - 10 },
    ];
    ctx.beginPath();
    ctx.moveTo(zig[0].x, zig[0].y);
    for (let i = 1; i < zig.length; i++) ctx.lineTo(zig[i].x, zig[i].y);
    ctx.strokeStyle = 'rgba(255, 180, 50, 0.7)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(255, 180, 50, 0.3)';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Label
    ctx.fillStyle = 'rgba(255, 180, 50, 0.4)';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('L=' + inductance.toFixed(2), indSegX, indY - 12);
  }

  // ── Source marker (left) ──
  const srcX = screenX[0], srcY = screenY[0];
  ctx.shadowBlur = 22;
  ctx.shadowColor = '#ff6b35';
  const srcGrad = ctx.createRadialGradient(srcX - 2, srcY - 2, 1, srcX, srcY, 8);
  srcGrad.addColorStop(0, '#ffcc80');
  srcGrad.addColorStop(0.4, '#ff8c42');
  srcGrad.addColorStop(0.7, '#e06020');
  srcGrad.addColorStop(1, 'rgba(200, 80, 20, 0)');
  ctx.beginPath();
  ctx.arc(srcX, srcY, 7, 0, Math.PI * 2);
  ctx.fillStyle = srcGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 140, 66, 0.4)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('源', srcX, Math.min(srcY + 22, h - 6));

  // ── Load marker (right) ──
  const loadX_px = screenX[N - 1], loadY = screenY[N - 1];
  ctx.shadowBlur = 22;
  ctx.shadowColor = '#ff44aa';
  const loadGrad = ctx.createRadialGradient(loadX_px - 2, loadY - 2, 1, loadX_px, loadY, 8);
  loadGrad.addColorStop(0, '#ffaadd');
  loadGrad.addColorStop(0.4, '#ff44aa');
  loadGrad.addColorStop(0.7, '#cc2088');
  loadGrad.addColorStop(1, 'rgba(200, 30, 120, 0)');
  ctx.beginPath();
  ctx.arc(loadX_px, loadY, 7, 0, Math.PI * 2);
  ctx.fillStyle = loadGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 68, 170, 0.4)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('负载', loadX_px, Math.min(loadY + 22, h - 6));

  // ── Direction label ──
  ctx.fillStyle = 'rgba(80, 120, 180, 0.25)';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('波传播方向 →', marginX + (w - 2 * marginX) * 0.5, h - 6);
}
