// ═══════════════════════════════════════════════════════════════
//  Internationalization — Chinese / English
//  Module 9: Language switching for all UI text
// ═══════════════════════════════════════════════════════════════

// ── Core ──
function t(zh, en) {
  return language === 'en' ? en : zh;
}

// ── Toggle button ──
const langBtn = document.getElementById('langBtn');

langBtn.addEventListener('click', (e) => {
  e.preventDefault();
  const newLang = language === 'zh' ? 'en' : 'zh';
  language = newLang;
  applyLanguage();
});

// ═══════════════════════════════════════════════════════════════
//  Translation Map for Static HTML Elements
// ═══════════════════════════════════════════════════════════════

const textMap = {
  // ── Header ──
  'pageTitle': { zh: '传输线阻抗匹配模拟', en: 'Transmission Line Impedance Matching Simulator' },
  'h1': { zh: '⚡ 传输线阻抗匹配', en: '⚡ Transmission Line Impedance Matching' },
  'subtitle': {
    zh: 'FDTD 时域仿真 · 复阻抗负载 · <span>Smith 圆图</span>',
    en: 'FDTD Time-Domain · Complex Impedance Load · <span>Smith Chart</span>'
  },
  'langBtn': { zh: '🌐 中/EN', en: '🌐 中/EN' },
  'guideBtn': { zh: '📖 使用指南', en: '📖 User Guide' },
  'theoryBtn': { zh: '📐 圆图理论', en: '📐 Smith Chart Theory' },

  // ── Panel buttons ──
  'resetBtn': { zh: '⟳重置', en: '⟳Reset' },
  'traceBtn': { zh: '⊡追踪', en: '⊡Trace' },
  'clearTraceBtn': { zh: '清除', en: 'Clear' },
  'exportBtn': { zh: '📋导出', en: '📋Export' },
  'importBtn': { zh: '📂导入', en: '📂Import' },

  // ── Dslider names (identified by position in .side-panel) ──
  'dslider-name-0': { zh: '频率 =', en: 'Frequency =' },
  'dslider-name-1': { zh: '振幅 =', en: 'Amplitude =' },
  'dslider-name-2': { zh: '宽度 σ =', en: 'Width σ =' },
  'dslider-name-3': { zh: '线长 =', en: 'Length =' },
  'dslider-name-4': { zh: 'R =', en: 'R =' },
  'dslider-name-5': { zh: 'X =', en: 'X =' },

  // ── Load Z display ──
  'loadZLabel': { zh: 'z', en: 'z' },

  // ── Stub section ──
  'stubSectionLabel': { zh: '短截线', en: 'Stub' },
  'stubPosName': { zh: '位置 =', en: 'Position =' },
  'stubLenName': { zh: '长度 =', en: 'Length =' },

  // ── Inductor section ──
  'indSectionLabel': { zh: '电感', en: 'Inductor' },
  'indPosName': { zh: '位置 =', en: 'Position =' },

  // ── Mode group labels ──
  'modeTransverse': { zh: '横波', en: 'Transverse' },
  'modeLongitudinal': { zh: '纵波', en: 'Longitudinal' },
  'envGaussian': { zh: '高斯', en: 'Gaussian' },
  'envSigmoid': { zh: 'Sigmoid', en: 'Sigmoid' },
  'envStep': { zh: '阶跃', en: 'Step' },

  // ── Stub type ──
  'stubShort': { zh: '短路', en: 'Short' },
  'stubOpen': { zh: '开路', en: 'Open' },

  // ── Stub/Ind enable buttons ──
  'stubEnableBtn': { zh: '关闭', en: 'Off' },
  'indEnableBtn': { zh: '关闭', en: 'Off' },

  // ── Smith chart reference points ──
  'refShort': { zh: '短路', en: 'Short' },
  'refOpen': { zh: '开路', en: 'Open' },
  'refMatch': { zh: '匹配', en: 'Match' },

  // ── Info bar ──
  'returnLossLabel': { zh: '回波损耗', en: 'Return Loss' },

  // ── Smith Z/Y toggle ──
  'smithModeTitle': { zh: '切换 Z/Y 模式', en: 'Toggle Z/Y mode' },
};

// Mode button order in DOM: [横波, 纵波]
const modeGroupBtns = document.querySelectorAll('#modeGroup .btn');
const envGroupBtns = document.querySelectorAll('#envGroup .btn');
// stubTypeBtns is declared in 01-state.js — reused here as a global

function applyLanguage() {
  // ── Page title ──
  document.title = textMap['pageTitle'][language];

  // ── Header ──
  document.querySelector('.header h1').textContent = textMap['h1'][language];
  document.querySelector('.header .subtitle').innerHTML = textMap['subtitle'][language];

  // ── Header links ──
  guideBtn.textContent = textMap['guideBtn'][language];
  theoryBtn.textContent = textMap['theoryBtn'][language];

  // ── Panel buttons ──
  resetBtn.textContent    = textMap['resetBtn'][language];
  traceBtn.textContent    = tracing
    ? (language === 'en' ? '■ Stop' : '■ 停止')
    : (language === 'en' ? '⊡ Trace' : '⊡ 追踪');
  clearTraceBtn.textContent = textMap['clearTraceBtn'][language];
  exportBtn.textContent   = textMap['exportBtn'][language];
  importBtn.textContent   = textMap['importBtn'][language];

  // ── Dslider names ──
  // All .dslider-name elements in side-panels
  const nameEls = document.querySelectorAll('.side-panel .dslider-name');
  const nameKeys = ['dslider-name-0', 'dslider-name-1', 'dslider-name-2',
                    'dslider-name-3', 'dslider-name-4', 'dslider-name-5'];
  nameEls.forEach((el, i) => {
    if (i < nameKeys.length) el.textContent = textMap[nameKeys[i]][language];
  });

  // ── Load Z label inside right panel ──
  const loadZContainer = loadZDisplay.parentNode;
  const loadZLabelEl = loadZContainer.querySelector('sub')?.parentNode;
  // Update just the text before the <sub> tag
  const subEl = loadZContainer.querySelector('sub');
  if (subEl) {
    const parent = subEl.parentNode;
    // Keep the <sub> and <span> intact, only update the leading text node
    const textNode = parent.childNodes[0];
    if (textNode) textNode.textContent = textMap['loadZLabel'][language];
  }

  // ── Mode buttons ──
  if (modeGroupBtns.length >= 2) {
    modeGroupBtns[0].textContent = textMap['modeTransverse'][language];
    modeGroupBtns[1].textContent = textMap['modeLongitudinal'][language];
  }

  // ── Env buttons ──
  if (envGroupBtns.length >= 3) {
    envGroupBtns[0].textContent = textMap['envGaussian'][language];
    envGroupBtns[1].textContent = textMap['envSigmoid'][language];
    envGroupBtns[2].textContent = textMap['envStep'][language];
  }

  // ── Stub section ──
  const stubSectionLabels = document.querySelectorAll('.stub-ind-panel .dslider-row-header .section-label');
  if (stubSectionLabels.length >= 1) {
    stubSectionLabels[0].textContent = textMap['stubSectionLabel'][language];
  }
  // Stub enable button
  stubEnableBtn.textContent = stubEnabled
    ? (language === 'en' ? 'On' : '开启')
    : textMap['stubEnableBtn'][language];
  // Stub type buttons
  if (stubTypeBtns.length >= 2) {
    stubTypeBtns[0].textContent = textMap['stubShort'][language];
    stubTypeBtns[1].textContent = textMap['stubOpen'][language];
  }
  // Stub dslider names
  const stubNameEls = document.querySelectorAll('.stub-ind-panel .dslider-name');
  if (stubNameEls.length >= 2) {
    stubNameEls[0].textContent = textMap['stubPosName'][language];
    stubNameEls[1].textContent = textMap['stubLenName'][language];
  }

  // ── Inductor section ──
  if (stubSectionLabels.length >= 2) {
    stubSectionLabels[1].textContent = textMap['indSectionLabel'][language];
  }
  indEnableBtn.textContent = indEnabled
    ? (language === 'en' ? 'On' : '开启')
    : textMap['indEnableBtn'][language];
  // Inductor dslider names
  if (stubNameEls.length >= 4) {
    stubNameEls[2].textContent = textMap['indPosName'][language];
    // ind L name stays as "L ="
  }

  // ── Info bar ──
  // Update the return loss label text node
  const rlItems = document.querySelectorAll('.info-item');
  for (const item of rlItems) {
    if (item.querySelector('.rl-loss')) {
      // Replace text before the <strong> tag
      const strong = item.querySelector('strong');
      if (strong) {
        const textNode = item.childNodes[0];
        if (textNode) textNode.textContent = textMap['returnLossLabel'][language] + ' ';
      }
    }
  }

  // ── Smith mode toggle title ──
  smithModeBtn.title = textMap['smithModeTitle'][language];

  // ── Dynamic content that needs re-render ──
  updateInfo();

  // ── Re-render Smith chart and impedance plane ──
  // (they'll be re-drawn on next animation frame)
}
