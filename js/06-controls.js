// ═══════════════════════════════════════════════════════════════
//  Controls, Info Bar, Export, and UI Helpers
//  Module 6: All user interaction bindings
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
//  Info Bar
// ═══════════════════════════════════════════════════════════════

function updateInfo() {
  const hasEvents = stubEnabled || indEnabled;
  const gamma = hasEvents ? computeOverallGamma() : computeGammaParams();
  const gammaPhaseDeg = Math.atan2(gamma.im, gamma.re) * 180 / Math.PI;
  const gammaMagVal = Math.sqrt(gamma.re * gamma.re + gamma.im * gamma.im);

  modeTag.textContent = isTransverse ? t('横波', 'Transverse') : t('纵波', 'Longitudinal');
  modeTag.className = 'tag ' + (isTransverse ? 'tag-transverse' : 'tag-longitudinal');

  gammaMag.textContent = gammaMagVal.toFixed(3);
  gammaPhase.textContent = gammaPhaseDeg.toFixed(1) + '°';

  if (gammaMagVal < 1e-4) {
    returnLoss.textContent = '∞ dB';
  } else {
    returnLoss.textContent = (-20 * Math.log10(gammaMagVal)).toFixed(1) + ' dB';
  }

  if (gammaMagVal < 0.001) {
    vswrDisplay.textContent = '1.00';
  } else {
    vswrDisplay.textContent = ((1 + gammaMagVal) / (1 - gammaMagVal)).toFixed(2);
  }

  const lambda = 2 * Math.PI / omega0;
  wavelengthDisplay.textContent = lambda.toFixed(2);
  elecLength.textContent = (L_total / lambda).toFixed(2);

  // Stub / inductor info (use centralized DOM refs from state.js)
  if (stubEnabled && stubInfoEl) {
    stubInfoEl.style.display = 'inline';
    stubInfoEl.innerHTML = t('短截线', 'Stub') + ' <strong style="color:#00c896;">' +
      (stubType === 'short' ? t('短路', 'Short') : t('开路', 'Open')) + ' @d=' + stubPosition.toFixed(2) + '</strong>';
  } else if (stubInfoEl) {
    stubInfoEl.style.display = 'none';
  }
  if (indEnabled && indInfoEl) {
    indInfoEl.style.display = 'inline';
    indInfoEl.innerHTML = t('电感', 'Inductor') + ' <strong style="color:#ffb432;">L=' + inductance.toFixed(2) +
      ' @d=' + indPosition.toFixed(2) + '</strong>';
  } else if (indInfoEl) {
    indInfoEl.style.display = 'none';
  }
}

// ═══════════════════════════════════════════════════════════════
//  Controls
// ═══════════════════════════════════════════════════════════════

freqSlider.addEventListener('input', () => {
  omega0 = parseFloat(freqSlider.value);
  freqDisplay.textContent = omega0.toFixed(2);
  updateInfo();
});

ampSlider.addEventListener('input', () => {
  amplitude = parseFloat(ampSlider.value);
  ampDisplay.textContent = amplitude.toFixed(2);
});

widthSlider.addEventListener('input', () => {
  gaussianWidth = parseFloat(widthSlider.value);
  widthDisplay.textContent = gaussianWidth.toFixed(2);
});

lengthSlider.addEventListener('input', () => {
  L_total = parseFloat(lengthSlider.value);
  lengthDisplay.textContent = L_total.toFixed(2);
  const lambda = 2 * Math.PI / omega0;
  lengthLambda.textContent = (L_total / lambda).toFixed(2) + 'λ';
  recomputeGrid();
});

loadRSlider.addEventListener('input', () => {
  loadR = parseFloat(loadRSlider.value);
  loadRDisplay.textContent = loadR.toFixed(2);
  updateZDisplay();
});

loadXSlider.addEventListener('input', () => {
  loadX = parseFloat(loadXSlider.value);
  loadXDisplay.textContent = (loadX >= 0 ? '+' : '') + loadX.toFixed(2);
  updateZDisplay();
});

function updateZDisplay() {
  const sign = loadX >= 0 ? '+' : '-';
  loadZDisplay.innerHTML = loadR.toFixed(2) + ' ' + sign + ' j' + Math.abs(loadX).toFixed(2);
  updateInfo();
}

// Mode buttons
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    isTransverse = btn.dataset.mode === 'transverse';
    updateInfo();
  });
});

// ── Envelope type buttons ──
envBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    envBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    envelopeType = btn.dataset.env;
    resetSimulation();
  });
});

// Reset
resetBtn.addEventListener('click', () => {
  resetSimulation();
});

// ── Trace controls ──
traceBtn.addEventListener('click', () => {
  tracing = !tracing;
  traceBtn.textContent = tracing ? t('■ 停止', '■ Stop') : t('⊡ 追踪', '⊡ Trace');
  traceBtn.classList.toggle('active', tracing);
  if (tracing) {
    traceData = [];
    traceFrameCount = 0;
  }
});

clearTraceBtn.addEventListener('click', () => {
  traceData = [];
  traceFrameCount = 0;
  if (traceCtx) traceCtx.clearRect(0, 0, mainW, mainH);
});

// ── Export button ──
exportBtn.addEventListener('click', exportParamsToClipboard);

// ── Smith chart Z/Y toggle ──
smithModeBtn.addEventListener('click', () => {
  smithZMode = !smithZMode;
  smithModeBtn.textContent = smithZMode ? 'Z' : 'Y';
});

// ── Stub controls ──
stubEnableBtn.addEventListener('click', () => {
  stubEnabled = !stubEnabled;
  stubEnableBtn.textContent = stubEnabled ? t('开启', 'On') : t('关闭', 'Off');
  stubEnableBtn.classList.toggle('active', stubEnabled);
  if (stubEnabled) recomputeStubGrid();
  resetSimulation();
});

stubTypeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    stubTypeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    stubType = btn.dataset.stubType;
    resetSimulation();
  });
});

stubPosSlider.addEventListener('input', () => {
  stubPosition = parseFloat(stubPosSlider.value);
  stubPosDisplay.textContent = stubPosition.toFixed(2);
  recomputeStubGrid();
  resetSimulation();
});

stubLenSlider.addEventListener('input', () => {
  stubLength = parseFloat(stubLenSlider.value);
  stubLenDisplay.textContent = stubLength.toFixed(2);
  const lambda = 2 * Math.PI / omega0;
  stubLenLambda.textContent = (stubLength / lambda).toFixed(2) + 'λ';
  recomputeStubGrid();
  resetSimulation();
});

// ── Inductor controls ──
indEnableBtn.addEventListener('click', () => {
  indEnabled = !indEnabled;
  indEnableBtn.textContent = indEnabled ? t('开启', 'On') : t('关闭', 'Off');
  indEnableBtn.classList.toggle('active', indEnabled);
  if (indEnabled) recomputeIndGrid();
  resetSimulation();
});

indPosSlider.addEventListener('input', () => {
  indPosition = parseFloat(indPosSlider.value);
  indPosDisplay.textContent = indPosition.toFixed(2);
  recomputeIndGrid();
  resetSimulation();
});

indLSlider.addEventListener('input', () => {
  inductance = parseFloat(indLSlider.value);
  indLDisplay.textContent = inductance.toFixed(2);
  resetSimulation();
});

// ═══════════════════════════════════════════════════════════════
//  Export — JSON clipboard
// ═══════════════════════════════════════════════════════════════

function exportParamsToClipboard() {
  const beta = omega0;
  const lambda = 2 * Math.PI / beta;

  // Compute gamma values
  const hasIndOrStub = stubEnabled || indEnabled;
  const gammaResult = hasIndOrStub ? computeOverallGamma() : computeGammaParams();

  const st = {
    // ── Input parameters ──
    frequency: { value: +omega0.toFixed(4), unit: '归一化 ω' },
    amplitude: { value: +amplitude.toFixed(4), unit: 'V' },
    gaussianWidth: { value: +gaussianWidth.toFixed(4), unit: '' },
    lineLength: { value: +L_total.toFixed(4), unit: '归一化长度' },
    lineLengthLambda: { value: +(L_total / lambda).toFixed(4), unit: 'λ' },
    loadR: { value: +loadR.toFixed(4), unit: '归一化 Ω' },
    loadX: { value: +loadX.toFixed(4), unit: '归一化 Ω' },
    envelopeType: envelopeType,

    // ── Stub ──
    stubEnabled: stubEnabled,
    stubType: stubType,
    stubPosition: { value: +stubPosition.toFixed(4), desc: '距负载距离 (0~1)' },
    stubLength: { value: +stubLength.toFixed(4), unit: '归一化长度' },
    stubLengthLambda: { value: +(stubLength / lambda).toFixed(4), unit: 'λ' },

    // ── Inductor ──
    indEnabled: indEnabled,
    indPosition: { value: +indPosition.toFixed(4), desc: '距负载距离 (0~1)' },
    inductance: { value: +inductance.toFixed(4), unit: '归一化 L' },

    // ── Derived / computed ──
    mode: isTransverse ? 'transverse' : 'longitudinal',
    wavelength: { value: +lambda.toFixed(4), unit: '归一化' },
    electricalLength: { value: +(L_total / lambda).toFixed(4), unit: 'λ' },

    // ── Reflection coefficient ──
    gamma: {
      re: +gammaResult.re.toFixed(6),
      im: +gammaResult.im.toFixed(6),
      mag: +gammaResult.mag.toFixed(6),
      phaseDeg: +gammaResult.phase.toFixed(4),
      phaseRad: +(Math.atan2(gammaResult.im, gammaResult.re)).toFixed(6),
    },

    // ── Derived metrics ──
    returnLoss: {
      value: gammaResult.mag > 1e-10 ? +(-20 * Math.log10(gammaResult.mag)).toFixed(4) : Infinity,
      unit: 'dB'
    },
    vswr: {
      value: gammaResult.mag > 0.001 ? +((1 + gammaResult.mag) / (1 - gammaResult.mag)).toFixed(4) : 1,
      unit: ''
    },

    // ── Input impedance ──
    inputImpedance: {
      re: +gammaResult.z.re.toFixed(4),
      im: +gammaResult.z.im.toFixed(4)
    },
    loadImpedance: {
      re: loadR,
      im: loadX
    },

    // ── Timestamp ──
    exportedAt: new Date().toISOString(),
  };

  const json = JSON.stringify(st, null, 2);

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).then(() => {
      const orig = exportBtn.textContent;
      exportBtn.textContent = t('✅ 已复制!', '✅ Copied!');
      setTimeout(() => { exportBtn.textContent = orig; }, 2000);
    }).catch(() => {
      fallbackCopy(json);
    });
  } else {
    fallbackCopy(json);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    const orig = exportBtn.textContent;
    exportBtn.textContent = t('✅ 已复制!', '✅ Copied!');
    setTimeout(() => { exportBtn.textContent = orig; }, 2000);
  } catch (e) {
    alert(t('复制失败，请手动复制控制台输出的 JSON', 'Copy failed. Copy the JSON from the console.'));
    console.log('--- 导出 JSON ---\n' + text + '\n---');
  }
  document.body.removeChild(ta);
}

// ═══════════════════════════════════════════════════════════════
//  Import — JSON file
// ═══════════════════════════════════════════════════════════════

const importBtn = document.getElementById('importBtn');
const importFileInput = document.getElementById('importFileInput');

importBtn.addEventListener('click', () => {
  importFileInput.click();
});

importFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    importParamsFromJSON(evt.target.result);
    importFileInput.value = ''; // allow re-importing same file
  };
  reader.readAsText(file);
});

function importParamsFromJSON(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);

    // Helper: extract numeric value from export format {value: N} or bare N
    function v(obj) {
      if (obj == null) return null;
      if (typeof obj === 'number') return obj;
      if (typeof obj === 'object' && 'value' in obj) return obj.value;
      return null;
    }

    function setSlider(slider, display, val, toFixed) {
      if (val === null) return;
      slider.value = val;
      display.textContent = Number(val).toFixed(toFixed);
    }

    // ── Frequency ──
    if (v(data.frequency) !== null) {
      omega0 = v(data.frequency);
      setSlider(freqSlider, freqDisplay, omega0, 2);
    }
    // ── Amplitude ──
    if (v(data.amplitude) !== null) {
      amplitude = v(data.amplitude);
      setSlider(ampSlider, ampDisplay, amplitude, 2);
    }
    // ── Gaussian width ──
    if (v(data.gaussianWidth) !== null) {
      gaussianWidth = v(data.gaussianWidth);
      setSlider(widthSlider, widthDisplay, gaussianWidth, 2);
    }
    // ── Line length ──
    if (v(data.lineLength) !== null) {
      L_total = v(data.lineLength);
      setSlider(lengthSlider, lengthDisplay, L_total, 2);
    }
    // ── Load R ──
    if (v(data.loadR) !== null) {
      loadR = v(data.loadR);
      setSlider(loadRSlider, loadRDisplay, loadR, 2);
    }
    // ── Load X ──
    if (v(data.loadX) !== null) {
      loadX = v(data.loadX);
      loadXSlider.value = loadX;
      loadXDisplay.textContent = (loadX >= 0 ? '+' : '') + loadX.toFixed(2);
    }

    // ── Envelope type ──
    if (data.envelopeType && ['gaussian', 'sigmoid', 'step'].includes(data.envelopeType)) {
      envelopeType = data.envelopeType;
      envBtns.forEach(b => b.classList.toggle('active', b.dataset.env === envelopeType));
    }

    // ── Wave mode ──
    if (data.mode && ['transverse', 'longitudinal'].includes(data.mode)) {
      isTransverse = data.mode === 'transverse';
      modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === data.mode));
    }

    // ── Stub ──
    stubEnabled = data.stubEnabled === true;
    stubEnableBtn.textContent = stubEnabled ? '开启' : '关闭';
    stubEnableBtn.classList.toggle('active', stubEnabled);

    if (data.stubType && ['short', 'open'].includes(data.stubType)) {
      stubType = data.stubType;
      stubTypeBtns.forEach(b => b.classList.toggle('active', b.dataset.stubType === stubType));
    }
    if (v(data.stubPosition) !== null) {
      stubPosition = v(data.stubPosition);
      setSlider(stubPosSlider, stubPosDisplay, stubPosition, 2);
    }
    if (v(data.stubLength) !== null) {
      stubLength = v(data.stubLength);
      setSlider(stubLenSlider, stubLenDisplay, stubLength, 2);
    }

    // ── Inductor ──
    indEnabled = data.indEnabled === true;
    indEnableBtn.textContent = indEnabled ? '开启' : '关闭';
    indEnableBtn.classList.toggle('active', indEnabled);

    if (v(data.indPosition) !== null) {
      indPosition = v(data.indPosition);
      setSlider(indPosSlider, indPosDisplay, indPosition, 2);
    }
    if (v(data.inductance) !== null) {
      inductance = v(data.inductance);
      setSlider(indLSlider, indLDisplay, inductance, 2);
    }

    // ── Recompute derived values and reset ──
    const lambda = 2 * Math.PI / omega0;
    lengthLambda.textContent = (L_total / lambda).toFixed(2) + 'λ';
    stubLenLambda.textContent = (stubLength / lambda).toFixed(2) + 'λ';

    recomputeGrid();
    updateZDisplay();
    updateInfo();

    // ── Feedback ──
    const orig = importBtn.textContent;
    importBtn.textContent = t('✅ 已导入!', '✅ Imported!');
    setTimeout(() => { importBtn.textContent = orig; }, 2000);

  } catch (e) {
    alert(t('导入失败: ', 'Import failed: ') + e.message);
  }
}
// ═══════════════════════════════════════════════════════════════

function makeEditable(display, onCommit, toFixed) {
  display.style.cursor = 'pointer';
  display.title = '点击编辑';
  display.addEventListener('click', (e) => {
    e.stopPropagation();
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'value-input';
    input.value = display.textContent;
    input.step = 'any';
    display.style.display = 'none';
    display.parentNode.insertBefore(input, display.nextSibling);
    input.focus();
    input.select();
    let done = false;
    function commit() {
      if (done) return;
      done = true;
      const val = parseFloat(input.value);
      if (!isNaN(val)) {
        display.textContent = Number(val).toFixed(toFixed);
        onCommit(val);
      } else { display.style.display = ''; }
      input.remove();
      display.style.display = '';
    }
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') commit();
      if (e.key === 'Escape') { input.remove(); display.style.display = ''; }
    });
  });
}

/**
 * Dynamically set slider step based on range (≈ 500 steps total)
 */
function updateSliderStep(slider) {
  const range = parseFloat(slider.max) - parseFloat(slider.min);
  slider.step = range / 500;
}

/**
 * Setup one slider: insert clickable min/max bounds, make all three editable.
 * Layout: [label] [min] [======slider======] [value] [max]
 */
function setupSlider(sliderId, displayId, toFixed) {
  const slider = document.getElementById(sliderId);
  const display = document.getElementById(displayId);
  if (!slider || !display) return;

  const minVal = parseFloat(slider.min);
  const maxVal = parseFloat(slider.max);
  updateSliderStep(slider);

  // Use existing bound elements if present, otherwise create them
  let boundMin = slider.parentNode.querySelector('.bound-min');
  let boundMax = slider.parentNode.querySelector('.bound-max');

  if (!boundMin) {
    boundMin = document.createElement('span');
    boundMin.className = 'bound bound-min';
    boundMin.textContent = minVal.toFixed(toFixed);
    slider.parentNode.insertBefore(boundMin, slider);
  } else {
    boundMin.textContent = minVal.toFixed(toFixed);
  }

  if (!boundMax) {
    boundMax = document.createElement('span');
    boundMax.className = 'bound bound-max';
    boundMax.textContent = maxVal.toFixed(toFixed);
    slider.parentNode.insertBefore(boundMax, slider.nextSibling);
  } else {
    boundMax.textContent = maxVal.toFixed(toFixed);
  }

  // Value editable → sets slider + dispatches input
  makeEditable(display, (val) => {
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const clamped = Math.max(min, Math.min(max, val));
    slider.value = clamped;
    display.textContent = Number(clamped).toFixed(toFixed);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }, toFixed);

  // Min editable → updates slider.min + step
  makeEditable(boundMin, (val) => {
    slider.min = val;
    boundMin.textContent = Number(val).toFixed(toFixed);
    updateSliderStep(slider);
  }, toFixed);

  // Max editable → updates slider.max + step
  makeEditable(boundMax, (val) => {
    slider.max = val;
    boundMax.textContent = Number(val).toFixed(toFixed);
    updateSliderStep(slider);
  }, toFixed);
}
