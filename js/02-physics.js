// ═══════════════════════════════════════════════════════════════
//  Physics — FDTD Engine
//  Module 2: FDTD simulation core
// ═══════════════════════════════════════════════════════════════

function recomputeGrid() {
  dx = L_total / (N - 1);
  dt = 0.4 * dx;
  recomputeStubGrid();
  recomputeIndGrid();
  resetSimulation();
}

function recomputeStubGrid() {
  // Position measured from load: d ∈ [0,1] → k = round((1-d)*(N-1))
  // d=0 (at load) → k=N-2, d=1 (at source) → k=1
  k_stub = Math.max(1, Math.min(N - 2, Math.round((1 - stubPosition) * (N - 1))));
  N_stub = Math.max(2, Math.round(stubLength / dx) + 1);
  if (N_stub > 300) N_stub = 300; // cap for performance
  V_stub = new Float64Array(N_stub);
  I_stub = new Float64Array(N_stub - 1);
}

function recomputeIndGrid() {
  // Position measured from load: d ∈ [0,1] → k = round((1-d)*(N-2))
  // d=0 (at load) → k=N-2, d=1 (at source) → k=0
  k_ind = Math.max(0, Math.min(N - 2, Math.round((1 - indPosition) * (N - 2))));
}

function resetSimulation() {
  V.fill(0);
  I.fill(0);
  I_prev.fill(0);
  Vc_load = 0;
  I_L = 0;
  V_R = 0;
  if (V_stub) V_stub.fill(0);
  if (I_stub) I_stub.fill(0);
  simTime = 0;
}

function sourceFunction(t) {
  const sigma_t = gaussianWidth;
  const t0 = 5 * sigma_t;          // center for gaussian / step
  const tHalf = 3 * sigma_t;       // midpoint for sigmoid

  let env;
  if (envelopeType === 'gaussian') {
    env = amplitude * Math.exp(-((t - t0) ** 2) / (2 * sigma_t * sigma_t));
  } else if (envelopeType === 'sigmoid') {
    env = amplitude / (1 + Math.exp(-(t - tHalf) / (sigma_t * 0.3)));
  } else { // step — immediate onset
    env = amplitude;
  }
  return env * Math.sin(omega0 * t);
}

function applyLoadBoundary() {
  // Clamp R to avoid division by zero
  const R_eq = Math.max(loadR, 1e-8);
  const x = loadX;
  const I_curr = I[N - 2];
  const V_curr = V[N - 1];
  const I_prev_val = I_prev[N - 2];

  if (Math.abs(x) < 1e-10) {
    // ── Purely resistive load ──
    if (R_eq > 1e8) {
      // Open circuit — free end (I=0)
      V[N - 1] = V_curr + (dt / dx) * I_curr;
    } else {
      const denom = 1 + dt / (dx * R_eq);
      V[N - 1] = (V_curr + (dt / dx) * I_curr) / denom;
    }
  } else if (x > 0) {
    // ── Inductive load (RL series) ──
    // Extra cell model: inductor is in physicsStep (I_L, V_R),
    // boundary node voltage updated by current difference:
    V[N - 1] += (dt / dx) * (I_curr - I_L);
  } else {
    // ── Capacitive load (RC series) ──
    // z_L = R + 1/(jωC)  →  V = R·I + V_C ,  dV_C/dt = I/C
    // C = -1/(X·ω)  (since X = -1/(ωC) for series RC)
    // Combined with FDTD update V_next = V_curr + (dt/dx)·(I_curr - I_load):
    const C_load = -1 / (x * omega0);
    const A = R_eq + dt / C_load;                 // R + dt/C
    // I_load = (V_next - Vc_load) / A
    // V_next = V_curr + (dt/dx)*I_curr - (dt/dx)*(V_next - Vc_load)/A
    const denom = 1 + dt / (dx * A);
    const num = V_curr + (dt / dx) * I_curr + (dt / (dx * A)) * Vc_load;
    V[N - 1] = num / denom;
    // Update capacitor voltage using the load current
    const I_load = (V[N - 1] - Vc_load) / A;
    Vc_load += dt * I_load / C_load;
  }

  // Save current for next step's derivative
  I_prev[N - 2] = I_curr;
}

function physicsStep() {
  simTime += dt;
  const t = simTime;

  // ── 1. Main line currents ──
  for (let k = 0; k < N - 1; k++) {
    if (indEnabled && k === k_ind) {
      // Series inductor: extra inductance in this segment
      I[k] += (dt / (dx + inductance)) * (V[k] - V[k + 1]);
    } else {
      I[k] += (dt / dx) * (V[k] - V[k + 1]);
    }
  }

  // ── 2. Stub currents (if enabled) ──
  if (stubEnabled && N_stub > 1) {
    for (let k = 0; k < N_stub - 1; k++) {
      I_stub[k] += (dt / dx) * (V_stub[k] - V_stub[k + 1]);
    }
  }

  // ── 2b. RL load inductor (extra cell model) ──
  if (loadX > 0) {
    I_L += (dt / (loadX / omega0)) * (V[N - 1] - V_R);
    V_R = loadR * I_L;
  }

  // ── 3. Main line interior voltages ──
  for (let k = 1; k < N - 1; k++) {
    if (stubEnabled && k === k_stub) {
      // Junction: current splits — stub draws I_stub[0] away
      V[k] += (dt / dx) * (I[k - 1] - I[k] - I_stub[0]);
    } else {
      V[k] += (dt / dx) * (I[k - 1] - I[k]);
    }
  }

  // ── 4. Stub interior voltages ──
  if (stubEnabled && N_stub > 2) {
    for (let k = 1; k < N_stub - 1; k++) {
      V_stub[k] += (dt / dx) * (I_stub[k - 1] - I_stub[k]);
    }
  }

  // ── 5. Source boundary — matched source (Z_s = Z₀ = 1) ──
  // Source injects wave while absorbing reflections (Z_s = Z₀)
  V[0] = sourceFunction(t) - I[0];

  // ── 6. Load boundary at right ──
  applyLoadBoundary();

  // ── 7. Stub boundaries ──
  if (stubEnabled && N_stub > 1) {
    // Junction clamp: stub base equals main line voltage at junction
    V_stub[0] = V[k_stub];

    // Stub end boundary
    if (stubType === 'short') {
      V_stub[N_stub - 1] = 0;  // short circuit
    } else {
      // Open circuit: free end
      V_stub[N_stub - 1] += (dt / dx) * I_stub[N_stub - 2];
    }
  }
}
