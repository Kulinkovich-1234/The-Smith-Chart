// ═══════════════════════════════════════════════════════════════
//  Transmission Line Impedance Matching Simulator
//  FDTD + Smith Chart
//  Module 1: Constants, State, and DOM References
// ═══════════════════════════════════════════════════════════════

// ── Constants ──
const N = 500;
const SUBSTEPS = 4;  // FDTD steps per frame (higher = faster simulation)
const RENDER_SCALE_T = 80;   // transverse pixel scale
const RENDER_SCALE_L = 30;   // longitudinal pixel scale

// ── State ──
let V = new Float64Array(N);       // voltage nodes
let I = new Float64Array(N - 1);   // current nodes (staggered)
let I_prev = new Float64Array(N - 1); // previous I for load BC

let Vc_load = 0.0;   // capacitor voltage for series RC load
let I_L = 0.0;       // load inductor current (extra cell model)
let V_R = 0.0;       // load resistor voltage (extra cell model)
let simTime = 0;

// User parameters
let omega0 = 4.0;
let amplitude = 1.0;
let gaussianWidth = 1.0;
let envelopeType = 'gaussian';   // 'gaussian' | 'sigmoid' | 'step'
let L_total = 3.0;
let loadR = 1.0;
let loadX = 0.5;
let isTransverse = true;
let smithZMode = true;   // Z-mode (true) or Y-mode (false)
let language = 'zh';     // 'zh' | 'en'

let isRunning = true;
const TRACE_INTERVAL = 5;
let tracing = false;
let traceData = [];
let traceFrameCount = 0;

// ── Stub state ──
let stubEnabled = false;
let stubType = 'short';          // 'short' | 'open'
let stubPosition = 0.5;          // distance from load (0..1 fraction)
let stubLength = 0.25;           // stub physical length
let k_stub = Math.round(0.5 * (N - 1));  // main line voltage node at junction
let N_stub = 0;
let V_stub = new Float64Array(0);
let I_stub = new Float64Array(0);

// ── Series inductor state ──
let indEnabled = false;
let indPosition = 0.75;          // distance from load (0..1 fraction)
let inductance = 0.3;            // normalized inductance
let k_ind = Math.round((1 - 0.75) * (N - 2));  // main line current node

// Derived grid parameters
let dx = L_total / (N - 1);
let dt = 0.4 * dx;

// ── Canvas contexts (initialized by resizeLayout) ──
let mainCtx, mainW, mainH, mainDpr;
let smithCtx, smithW, smithH;
let traceCanvas = null, traceCtx = null;
let impCtx, impW, impH;

// ── DOM refs ──
const mainCanvas = document.getElementById('mainCanvas');
const smithCanvas = document.getElementById('smithCanvas');
const impedanceCanvas = document.getElementById('impedanceCanvas');

const freqSlider = document.getElementById('freqSlider');
const ampSlider = document.getElementById('ampSlider');
const widthSlider = document.getElementById('widthSlider');
const lengthSlider = document.getElementById('lengthSlider');
const loadRSlider = document.getElementById('loadRSlider');
const loadXSlider = document.getElementById('loadXSlider');

const freqDisplay = document.getElementById('freqDisplay');
const ampDisplay = document.getElementById('ampDisplay');
const widthDisplay = document.getElementById('widthDisplay');
const lengthDisplay = document.getElementById('lengthDisplay');
const lengthLambda = document.getElementById('lengthLambda');
const loadRDisplay = document.getElementById('loadRDisplay');
const loadXDisplay = document.getElementById('loadXDisplay');
const loadZDisplay = document.getElementById('loadZDisplay');

const modeBtns = document.querySelectorAll('#modeGroup .btn');
const resetBtn = document.getElementById('resetBtn');

const modeTag = document.getElementById('modeTag');
const gammaMag = document.getElementById('gammaMag');
const gammaPhase = document.getElementById('gammaPhase');
const returnLoss = document.getElementById('returnLoss');
const vswrDisplay = document.getElementById('vswrDisplay');
const wavelengthDisplay = document.getElementById('wavelengthDisplay');
const elecLength = document.getElementById('elecLength');

// ── Trace controls ──
const traceBtn = document.getElementById('traceBtn');
const clearTraceBtn = document.getElementById('clearTraceBtn');

// ── Export ──
const exportBtn = document.getElementById('exportBtn');

// ── Smith mode toggle ──
const smithModeBtn = document.getElementById('smithModeBtn');

// ── Envelope buttons ──
const envBtns = document.querySelectorAll('#envGroup .btn');

// ── Stub controls ──
const stubEnableBtn = document.getElementById('stubEnableBtn');
const stubTypeBtns = document.querySelectorAll('#stubTypeGroup .btn');
const stubPosSlider = document.getElementById('stubPosSlider');
const stubLenSlider = document.getElementById('stubLenSlider');
const stubPosDisplay = document.getElementById('stubPosDisplay');
const stubLenDisplay = document.getElementById('stubLenDisplay');
const stubLenLambda = document.getElementById('stubLenLambda');

// ── Inductor controls ──
const indEnableBtn = document.getElementById('indEnableBtn');
const indPosSlider = document.getElementById('indPosSlider');
const indLSlider = document.getElementById('indLSlider');
const indPosDisplay = document.getElementById('indPosDisplay');
const indLDisplay = document.getElementById('indLDisplay');

// ── Info bar extras ──
const stubInfoEl = document.getElementById('stubInfo');
const indInfoEl = document.getElementById('indInfo');
