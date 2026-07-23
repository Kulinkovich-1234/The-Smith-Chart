// ═══════════════════════════════════════════════════════════════
//  Main Loop, Resize, and Init
//  Module 7: Application entry point
// ═══════════════════════════════════════════════════════════════

function animate() {
  if (isRunning) {
    for (let s = 0; s < SUBSTEPS; s++) {
      physicsStep();
    }
  }
  // Capture trace → draw to offscreen canvas
  if (tracing && traceCtx) {
    traceFrameCount++;
    if (traceFrameCount % TRACE_INTERVAL === 0) {
      traceData.push(new Float64Array(V));
      if (traceData.length > 200) traceData.shift();
      const marginX = 30;
      const spacing = (mainW - 2 * marginX) / (N - 1);
      const centerY = mainH * 0.5;
      const scale = isTransverse ? RENDER_SCALE_T : RENDER_SCALE_L;
      traceCtx.beginPath();
      for (let i = 0; i < N; i++) {
        const eqX = marginX + i * spacing;
        const disp = V[i] * scale;
        const px = isTransverse ? eqX : eqX + disp;
        const py = isTransverse ? centerY + disp : centerY;
        if (i === 0) traceCtx.moveTo(px, py);
        else traceCtx.lineTo(px, py);
      }
      traceCtx.strokeStyle = 'rgba(180, 190, 220, 0.07)';
      traceCtx.lineWidth = 0.8;
      traceCtx.stroke();
    }
  }
  renderMain();
  renderSmith();
  renderImpedancePlane();
  updateInfo();
  requestAnimationFrame(animate);
}

// ═══════════════════════════════════════════════════════════════
//  Resize
// ═══════════════════════════════════════════════════════════════

function onResize() {
  resizeLayout();
  // gridCacheDirty was removed — it was set but never read in the original code
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(onResize, 100);
});

// ═══════════════════════════════════════════════════════════════
//  Init
// ═══════════════════════════════════════════════════════════════

(function init() {
  onResize();
  resetSimulation();
  updateInfo();

  // Set initial display values
  freqDisplay.textContent = omega0.toFixed(2);
  ampDisplay.textContent = amplitude.toFixed(2);
  widthDisplay.textContent = gaussianWidth.toFixed(2);
  lengthDisplay.textContent = L_total.toFixed(2);
  const lambda = 2 * Math.PI / omega0;
  lengthLambda.textContent = (L_total / lambda).toFixed(2) + 'λ';
  loadRDisplay.textContent = loadR.toFixed(2);
  loadXDisplay.textContent = (loadX >= 0 ? '+' : '') + loadX.toFixed(2);
  updateZDisplay();

  // Stub/inductor initial displays
  stubPosDisplay.textContent = stubPosition.toFixed(2);
  stubLenDisplay.textContent = stubLength.toFixed(2);
  stubLenLambda.textContent = (stubLength / lambda).toFixed(2) + 'λ';
  indPosDisplay.textContent = indPosition.toFixed(2);
  indLDisplay.textContent = inductance.toFixed(2);

  // Setup click-to-edit + range editing for all sliders
  setupSlider('freqSlider', 'freqDisplay', 2);
  setupSlider('ampSlider', 'ampDisplay', 2);
  setupSlider('widthSlider', 'widthDisplay', 2);
  setupSlider('lengthSlider', 'lengthDisplay', 2);
  setupSlider('loadRSlider', 'loadRDisplay', 2);
  setupSlider('loadXSlider', 'loadXDisplay', 2);
  setupSlider('stubPosSlider', 'stubPosDisplay', 2);
  setupSlider('stubLenSlider', 'stubLenDisplay', 2);
  setupSlider('indPosSlider', 'indPosDisplay', 2);
  setupSlider('indLSlider', 'indLDisplay', 2);

  animate();
})();
