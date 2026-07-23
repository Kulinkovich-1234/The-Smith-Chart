// ═══════════════════════════════════════════════════════════════
//  Guide & Theory — Modal Content
//  Module 8: Interactive guide and Smith chart theory
// ═══════════════════════════════════════════════════════════════

// ── Modal DOM refs ──
const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');

// ── Open / Close ──
function openModal(title, html) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Re-render MathJax if present
  if (window.MathJax && MathJax.typesetPromise) {
    MathJax.typesetPromise([modalBody]).catch(() => {});
  }
}

function closeModal() {
  modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalOverlay.classList.contains('open')) closeModal();
});

// ═══════════════════════════════════════════════════════════════
//  Guide
// ═══════════════════════════════════════════════════════════════

const guideBtn = document.getElementById('guideBtn');
guideBtn.addEventListener('click', (e) => {
  e.preventDefault();
  openModal(t('📖 使用指南', '📖 User Guide'), buildGuideHTML());
});

function buildGuideHTML() {
  if (language === 'en') return buildGuideEN();
  return buildGuideZH();
}

function buildGuideZH() {
  return `
<h3>概览</h3>
<p>
  本模拟器使用 <strong>FDTD（时域有限差分）</strong> 方法，在传输线上进行电磁波时域仿真，
  并实时计算 <strong>反射系数</strong>、<strong>VSWR</strong>、<strong>回波损耗</strong> 等关键参数。
  右侧的 <strong>Smith 圆图</strong> 和 <strong>阻抗平面</strong> 同步显示阻抗轨迹，
  帮助直观理解阻抗匹配的原理。
</p>

<h3>信号源控制（左侧面板）</h3>

<h4>频率 <code style="color:#6ee7ff;">ω₀</code></h4>
<p>设置信号源的角频率。频率越高，波长越短（$\\lambda = 2\\pi/\\omega_0$），传输线上的驻波图案越密集。</p>

<h4>振幅</h4>
<p>信号源的峰值幅度，控制注入传输线的能量大小。</p>

<h4>宽度 <code style="color:#6ee7ff;">σ</code></h4>
<p>高斯包络 / 脉冲的半宽度，控制信号的时域持续时间。较宽的包络对应更窄的频谱。</p>

<h4>线长</h4>
<p>传输线的归一化物理长度。在 Smith 圆图上，较长的线对应更多的绕圈轨迹。</p>

<h4>波形模式</h4>
<p>
  <span class="highlight">横波</span> — 将电压值显示为垂直位移（类似示波器）；<br>
  <span class="highlight">纵波</span> — 将电压值显示为水平位移（类似拉伸/压缩）。
</p>

<h4>包络类型</h4>
<p>
  <span class="highlight">高斯</span> — 高斯调制的正弦脉冲，最平滑；<br>
  <span class="highlight">Sigmoid</span> — 平滑阶跃调制；<br>
  <span class="highlight">阶跃</span> — 突然开启的连续波。
</p>

<h3>负载控制（右侧面板）</h3>

<h4>电阻 <code style="color:#6ee7ff;">R</code></h4>
<p>负载的归一化电阻分量。R = 1 时与传输线特性阻抗匹配，反射最小。</p>

<h4>电抗 <code style="color:#6ee7ff;">X</code></h4>
<p>负载的归一化电抗分量。X > 0 呈感性，X < 0 呈容性。</p>

<h3>短截线 <span class="tag-stub">Stub</span></h3>
<p>
  短截线是一段并联在传输线上的开路或短路分支线，用于阻抗匹配。
</p>
<ul>
  <li><strong>开启/关闭</strong> — 启用或禁用短截线。</li>
  <li><strong>短路 / 开路</strong> — 选择短截线终端类型。短路短截线端电压为零；开路短截线端电流为零。</li>
  <li><strong>位置</strong> — 短截线接入点距负载的归一化距离 (0 ~ 1)。</li>
  <li><strong>长度</strong> — 短截线的归一化物理长度，决定其输入电抗值。</li>
</ul>
<p>
  在 Smith 圆图上，短截线连接点处显示 <span class="tag-stub">右</span>（接入前）和
  <span class="tag-stub">左</span>（接入后）两个 Γ 点，
  并以绿色虚线弧连接，表示沿等电导线（恒定电导）的导纳变化路径。
</p>

<h3>电感 <span class="tag-ind">Inductor</span></h3>
<p>
  串联电感用于补偿负载的容性电抗，实现阻抗匹配。
</p>
<ul>
  <li><strong>开启/关闭</strong> — 启用或禁用串联电感。</li>
  <li><strong>位置</strong> — 电感接入点距负载的归一化距离 (0 ~ 1)。</li>
  <li><strong>L</strong> — 归一化电感值，决定串联电抗 $X_L = \\beta L$。</li>
</ul>
<p>
  在 Smith 圆图上，电感两侧显示 <span class="tag-ind">右</span>（串联前）和
  <span class="tag-ind">左</span>（串联后）两个 Γ 点，
  并以橙色虚线弧连接，表示沿等电阻线的阻抗变化路径。
</p>

<h3>Smith 圆图</h3>
<p>
  Smith 圆图是射频工程中常用的阻抗匹配工具。它将复反射系数平面上的所有可能阻抗值映射到单位圆内。
</p>
<ul>
  <li><strong>Z / Y 切换</strong> — 在阻抗模式和导纳模式之间切换显示。</li>
  <li><strong>蓝色轨迹</strong> — 从负载到源端的连续 Γ 轨迹，沿传输线每走一步对应一个旋转弧。</li>
  <li><strong>标记点</strong> — 负载点、短截线接入点（左/右）、电感接入点（左/右）、源端输入点。</li>
  <li><strong>SWR 圆</strong> — 以原点为中心的等 VSWR 圆（虚线）。</li>
  <li><strong>Γ_in / Γ_L</strong> — 输入反射系数和负载反射系数的幅值与相位。</li>
</ul>

<h3>阻抗平面</h3>
<p>
  在复阻抗平面上显示从负载到源端的阻抗轨迹，横轴为归一化电阻 R，纵轴为归一化电抗 X。
  匹配点 (1, 0) 处用绿色十字标记。
</p>

<h3>信息栏</h3>
<ul>
  <li><strong>Γ</strong> — 反射系数幅度与相位。</li>
  <li><strong>回波损耗</strong> (Return Loss) — $-20\\log_{10}|\\Gamma|$ dB，越大表示匹配越好。</li>
  <li><strong>VSWR</strong> — 电压驻波比，$(1+|\\Gamma|)/(1-|\\Gamma|)$，理想值为 1。</li>
  <li><strong>λ</strong> — 当前频率下的波长。</li>
  <li><strong>L/λ</strong> — 以波长为单位的电长度。</li>
</ul>

<h3>其他功能</h3>
<ul>
  <li><strong>⟳ 重置</strong> — 将仿真状态归零（清除场分布）。</li>
  <li><strong>⊡ 追踪</strong> — 开启后叠加显示波形包络的历史轨迹，便于观察驻波形成过程。</li>
  <li><strong>清除</strong> — 清除追踪轨迹。</li>
  <li><strong>📋 导出</strong> — 将所有参数导出为 JSON 并复制到剪贴板。</li>
  <li><strong>📂 导入</strong> — 从导出的 JSON 文件中恢复参数。</li>
</ul>
`;
}

function buildGuideEN() {
  return `
<h3>Overview</h3>
<p>
  This simulator uses the <strong>Finite-Difference Time-Domain (FDTD)</strong> method
  to simulate electromagnetic waves on a transmission line in real time.
  It computes key parameters — <strong>reflection coefficient</strong>,
  <strong>VSWR</strong>, and <strong>return loss</strong> — while the
  <strong>Smith chart</strong> and <strong>impedance plane</strong> display
  the impedance trajectory, providing an intuitive understanding of
  impedance matching.
</p>

<h3>Source Controls (Left Panel)</h3>

<h4>Frequency <code style="color:#6ee7ff;">ω₀</code></h4>
<p>Angular frequency of the source. Higher frequency means shorter wavelength
  ($\\lambda = 2\\pi/\\omega_0$) and denser standing-wave patterns on the line.</p>

<h4>Amplitude</h4>
<p>Peak amplitude of the source signal, controlling the energy injected into the line.</p>

<h4>Width <code style="color:#6ee7ff;">σ</code></h4>
<p>Half-width of the Gaussian envelope / pulse, controlling the time-domain
  duration. A wider envelope corresponds to a narrower frequency spectrum.</p>

<h4>Line Length</h4>
<p>Normalized physical length of the transmission line. On the Smith chart,
  a longer line produces more rotation arcs.</p>

<h4>Wave Display Mode</h4>
<p>
  <span class="highlight">Transverse</span> — voltage shown as vertical displacement (oscilloscope-like);<br>
  <span class="highlight">Longitudinal</span> — voltage shown as horizontal displacement (stretch/compression).
</p>

<h4>Envelope Type</h4>
<p>
  <span class="highlight">Gaussian</span> — Gaussian-modulated sinusoidal pulse, smoothest;<br>
  <span class="highlight">Sigmoid</span> — smooth step modulation;<br>
  <span class="highlight">Step</span> — abruptly started continuous wave.
</p>

<h3>Load Controls (Right Panel)</h3>

<h4>Resistance <code style="color:#6ee7ff;">R</code></h4>
<p>Normalized load resistance. R = 1 matches the line characteristic impedance,
  minimizing reflections.</p>

<h4>Reactance <code style="color:#6ee7ff;">X</code></h4>
<p>Normalized load reactance. X > 0 is inductive, X < 0 is capacitive.</p>

<h3>Stub <span class="tag-stub">Stub</span></h3>
<p>A shunt branch (open or short-circuited) connected to the main line for impedance matching.</p>
<ul>
  <li><strong>On / Off</strong> — enable or disable the stub.</li>
  <li><strong>Short / Open</strong> — stub termination type. Short: zero voltage at end; Open: zero current.</li>
  <li><strong>Position</strong> — normalized distance from the load (0 ~ 1).</li>
  <li><strong>Length</strong> — normalized physical length, determines the stub's input reactance.</li>
</ul>
<p>
  On the Smith chart, two Γ points — <span class="tag-stub">R</span> (before stub)
  and <span class="tag-stub">L</span> (after stub) — are connected by a green
  dashed arc, tracing the constant-conductance (admittance) path through the shunt stub.
</p>

<h3>Inductor <span class="tag-ind">Inductor</span></h3>
<p>A series inductor used to compensate capacitive load reactance.</p>
<ul>
  <li><strong>On / Off</strong> — enable or disable the series inductor.</li>
  <li><strong>Position</strong> — normalized distance from the load (0 ~ 1).</li>
  <li><strong>L</strong> — normalized inductance, determines the series reactance $X_L = \\beta L$.</li>
</ul>
<p>
  On the Smith chart, two Γ points — <span class="tag-ind">R</span> (before inductor)
  and <span class="tag-ind">L</span> (after inductor) — are connected by an orange
  dashed arc, tracing the constant-resistance (impedance) path through the series inductor.
</p>

<h3>Smith Chart</h3>
<p>The Smith chart maps all passive impedances into the unit circle of the complex reflection
  coefficient plane, a standard tool in RF engineering.</p>
<ul>
  <li><strong>Z / Y toggle</strong> — switch between impedance and admittance display modes.</li>
  <li><strong>Blue trajectory</strong> — continuous Γ path from load to source, each step along the line
    corresponds to a rotation arc.</li>
  <li><strong>Markers</strong> — load, stub (R/L), inductor (R/L), and input impedance points.</li>
  <li><strong>SWR circle</strong> — constant-VSWR circle centered at the origin (dashed).</li>
  <li><strong>Γ_in / Γ_L</strong> — magnitude and phase of the input and load reflection coefficients.</li>
</ul>

<h3>Impedance Plane</h3>
<p>
  Displays the impedance trajectory in the complex impedance plane (R: horizontal, X: vertical).
  The matched point (1, 0) is marked with a green cross.
</p>

<h3>Info Bar</h3>
<ul>
  <li><strong>Γ</strong> — reflection coefficient magnitude and phase.</li>
  <li><strong>Return Loss</strong> — $-20\\log_{10}|\\Gamma|$ dB; higher values indicate better matching.</li>
  <li><strong>VSWR</strong> — $(1+|\\Gamma|)/(1-|\\Gamma|)$; ideal value is 1.</li>
  <li><strong>λ</strong> — wavelength at the current frequency.</li>
  <li><strong>L/λ</strong> — electrical length in wavelengths.</li>
</ul>

<h3>Other Features</h3>
<ul>
  <li><strong>⟳ Reset</strong> — zero the simulation state (clear field distribution).</li>
  <li><strong>⊡ Trace</strong> — overlay waveform history to observe standing-wave formation.</li>
  <li><strong>Clear</strong> — clear the trace overlay.</li>
  <li><strong>📋 Export</strong> — export all parameters as JSON to the clipboard.</li>
  <li><strong>📂 Import</strong> — restore parameters from a previously exported JSON file.</li>
</ul>
`;
}

// ═══════════════════════════════════════════════════════════════
//  Theory — Smith Chart & Transmission Line
// ═══════════════════════════════════════════════════════════════

const theoryBtn = document.getElementById('theoryBtn');
theoryBtn.addEventListener('click', (e) => {
  e.preventDefault();
  openModal(t('📐 Smith 圆图理论推导', '📐 Smith Chart Theory'), buildTheoryHTML());
});

function buildTheoryHTML() {
  if (language === 'en') return buildTheoryEN();
  return buildTheoryZH();
}

function buildTheoryZH() {
  return `
<h3>1. 传输线方程与波动解</h3>
<p>
  均匀传输线上的电压和电流满足<a>电报方程</a>（Telegrapher's Equations）：
</p>
<div class="math-block">
  $$
  \\frac{\\partial V(z,t)}{\\partial z} = -L\\frac{\\partial I(z,t)}{\\partial t}, \\qquad
  \\frac{\\partial I(z,t)}{\\partial z} = -C\\frac{\\partial V(z,t)}{\\partial t}
  $$
</div>
<p>
  对于简谐稳态信号 $V(z,t) = V(z)e^{j\\omega t}$，$I(z,t) = I(z)e^{j\\omega t}$，
  方程简化为：
</p>
<div class="math-block">
  $$
  \\frac{d^2 V(z)}{dz^2} + \\beta^2 V(z) = 0, \\qquad
  \\frac{d^2 I(z)}{dz^2} + \\beta^2 I(z) = 0
  $$
</div>
<p>
  其中传播常数 $\\beta = \\omega\\sqrt{LC}$。通解为入射波与反射波的叠加：
</p>
<div class="math-block">
  $$
  V(z) = V_0^+ e^{-j\\beta z} + V_0^- e^{j\\beta z}
  $$
  $$
  I(z) = \\frac{V_0^+}{Z_0} e^{-j\\beta z} - \\frac{V_0^-}{Z_0} e^{j\\beta z}
  $$
</div>
<p>
  特性阻抗 $Z_0 = \\sqrt{L/C}$。在本模拟器中取 $Z_0 = 1$（归一化）。
</p>

<h3>2. 反射系数</h3>
<p>
  在负载端 $z = 0$ 处，负载阻抗 $Z_L$ 与线上电压电流的关系为 $V(0)/I(0) = Z_L$。
  定义反射系数为反射波与入射波的电压比：
</p>
<div class="math-block">
  $$
  \\Gamma = \\frac{V_0^-}{V_0^+} = \\frac{Z_L - Z_0}{Z_L + Z_0}
  $$
</div>
<p>
  在归一化阻抗 $z = Z/Z_0 = r + jx$ 下：
</p>
<div class="math-block">
  $$
  \\Gamma = \\frac{z - 1}{z + 1} = |\\Gamma| e^{j\\theta}
  $$
</div>
<p>
  反射系数的幅度 $|\\Gamma|$ 决定了驻波比和回波损耗：
</p>
<div class="math-block">
  $$
  \\text{VSWR} = \\frac{1 + |\\Gamma|}{1 - |\\Gamma|}, \\qquad
  \\text{RL} = -20\\log_{10}|\\Gamma|\\;\\text{(dB)}
  $$
</div>

<h3>3. 沿线阻抗变换</h3>
<p>
  在距负载 $d$ 处向负载方向看的输入阻抗为：
</p>
<div class="math-block">
  $$
  Z(d) = Z_0 \\frac{Z_L + jZ_0\\tan(\\beta d)}{Z_0 + jZ_L\\tan(\\beta d)}
  $$
</div>
<p>
  对应的反射系数沿传输线旋转：
</p>
<div class="math-block">
  $$
  \\Gamma(d) = \\Gamma_L \\, e^{-2j\\beta d}
  $$
</div>
<p>
  在 Smith 圆图上，这表现为沿等 $|\\Gamma|$ 圆（等 VSWR 圆）顺时针旋转，
  每走过 $\\lambda/2$ 回到同一点。
</p>

<h3>4. Smith 圆图的构造</h3>
<p>
  Smith 圆图的核心思想是将复 $\\Gamma$ 平面上的单位圆内部映射到所有无源阻抗
  ($r \\ge 0$) 。由反射系数公式反解归一化阻抗：
</p>
<div class="math-block">
  $$
  z = r + jx = \\frac{1 + \\Gamma}{1 - \\Gamma}
  $$
</div>
<p>
  令 $\\Gamma = \\Gamma_r + j\\Gamma_i$，分离实虚部可得等电阻圆和等电抗圆的方程：
</p>
<div class="math-block">
  $$
  \\left(\\Gamma_r - \\frac{r}{1+r}\\right)^2 + \\Gamma_i^2 = \\left(\\frac{1}{1+r}\\right)^2
  $$
  $$
  (\\Gamma_r - 1)^2 + \\left(\\Gamma_i - \\frac{1}{x}\\right)^2 = \\left(\\frac{1}{x}\\right)^2
  $$
</div>
<p>
  每个归一化电阻 $r$ 对应一个圆心在 $[r/(1+r), 0]$、
  半径为 $1/(1+r)$ 的圆；<br>
  每个归一化电抗 $x$ 对应一个圆心在 $[1, 1/x]$、
  半径为 $1/|x|$ 的圆。
</p>
<p>
  特殊点：
</p>
<ul>
  <li>$\\Gamma = 0$（圆心）→ 匹配状态 $z = 1$</li>
  <li>$\\Gamma = -1$（最左端）→ 短路 $z = 0$</li>
  <li>$\\Gamma = +1$（最右端）→ 开路 $z = \\infty$</li>
  <li>上半平面 ($\\Gamma_i > 0$) → 感性阻抗 ($x > 0$)</li>
  <li>下半平面 ($\\Gamma_i < 0$) → 容性阻抗 ($x < 0$)</li>
</ul>

<h3>5. 导纳模式</h3>
<p>
  归一化导纳 $y = 1/z = g + jb$。在 Smith 圆图上，
  从阻抗到导纳相当于绕原点旋转 $180^\\circ$：
</p>
<div class="math-block">
  $$
  \\Gamma_Y = -\\Gamma_Z
  $$
</div>
<p>
  本模拟器提供 Z / Y 一键切换，方便在阻抗圆图和导纳圆图之间切换视角。
</p>

<h3>6. 短截线匹配原理</h3>
<p>
  并联短截线在接入点处提供一个纯电抗（或纯电纳）。在导纳视角下：
</p>
<div class="math-block">
  $$
  Y_{\\text{after}} = Y_{\\text{line}} + Y_{\\text{stub}}
  $$
</div>
<p>
  短路短截线输入阻抗 $Z_{\\text{stub}} = j\\tan(\\beta l)$；<br>
  开路短截线输入阻抗 $Z_{\\text{stub}} = -j\\cot(\\beta l)$。
</p>
<p>
  在 Smith 圆图上，并联短截线使阻抗沿 <strong>等电导线</strong>（constant-conductance circle）移动。
  本模拟器在短截线接点处以绿色虚线弧绘制此路径。
</p>

<h3>7. 串联电感</h3>
<p>
  串联电感在接入点处增加一个正电抗：
</p>
<div class="math-block">
  $$
  Z_{\\text{after}} = Z_{\\text{line}} + j\\beta L
  $$
</div>
<p>
  在 Smith 圆图上，串联电感使阻抗沿 <strong>等电阻线</strong>（constant-resistance circle）移动。
  本模拟器在电感两侧以橙色虚线弧绘制此路径。
</p>

<h3>8. FDTD 时域仿真</h3>
<p>
  本模拟器使用<strong>时域有限差分法</strong>（FDTD）直接在时域求解传输线方程。
  将传输线离散为 $N = 500$ 个节点，电压和电流在交错网格上更新：
</p>
<div class="math-block">
  $$
  I_k^{n+1} = I_k^n + \\frac{\\Delta t}{\\Delta x}\\left(V_k^n - V_{k+1}^n\\right)
  $$
  $$
  V_k^{n+1} = V_k^n + \\frac{\\Delta t}{\\Delta x}\\left(I_{k-1}^{n+1} - I_k^{n+1}\\right)
  $$
</div>
<p>
  源端采用匹配源边界 $(Z_s = Z_0)$，负载端根据 $Z_L = R + jX$ 处理。
  短截线和电感接入点分别在电流和电压更新方程中引入额外项。
</p>

<hr style="border-color: rgba(60,80,160,0.15); margin: 20px 0;">

<p style="text-align:center; font-size:12px; color:#5068a0;">
  📐 由 Mathjax 提供支持
</p>
`;
}

function buildTheoryEN() {
  return `
<h3>1. Transmission Line Equations & Wave Solution</h3>
<p>
  The voltage and current on a uniform transmission line satisfy the
  <strong>Telegrapher's Equations</strong>:
</p>
<div class="math-block">
  $$
  \\frac{\\partial V(z,t)}{\\partial z} = -L\\frac{\\partial I(z,t)}{\\partial t}, \\qquad
  \\frac{\\partial I(z,t)}{\\partial z} = -C\\frac{\\partial V(z,t)}{\\partial t}
  $$
</div>
<p>
  For time-harmonic steady-state $V(z,t) = V(z)e^{j\\omega t}$, $I(z,t) = I(z)e^{j\\omega t}$,
  these reduce to the wave equation:
</p>
<div class="math-block">
  $$
  \\frac{d^2 V(z)}{dz^2} + \\beta^2 V(z) = 0, \\qquad
  \\frac{d^2 I(z)}{dz^2} + \\beta^2 I(z) = 0
  $$
</div>
<p>
  where the propagation constant $\\beta = \\omega\\sqrt{LC}$. The general solution is a
  superposition of forward and backward traveling waves:
</p>
<div class="math-block">
  $$
  V(z) = V_0^+ e^{-j\\beta z} + V_0^- e^{j\\beta z}
  $$
  $$
  I(z) = \\frac{V_0^+}{Z_0} e^{-j\\beta z} - \\frac{V_0^-}{Z_0} e^{j\\beta z}
  $$
</div>
<p>
  The characteristic impedance $Z_0 = \\sqrt{L/C}$. This simulator uses $Z_0 = 1$ (normalized).
</p>

<h3>2. Reflection Coefficient</h3>
<p>
  At the load $z = 0$, $V(0)/I(0) = Z_L$. The reflection coefficient is defined as the
  ratio of the reflected to incident voltage waves:
</p>
<div class="math-block">
  $$
  \\Gamma = \\frac{V_0^-}{V_0^+} = \\frac{Z_L - Z_0}{Z_L + Z_0}
  $$
</div>
<p>
  In terms of normalized impedance $z = Z/Z_0 = r + jx$:
</p>
<div class="math-block">
  $$
  \\Gamma = \\frac{z - 1}{z + 1} = |\\Gamma| e^{j\\theta}
  $$
</div>
<p>
  The magnitude $|\\Gamma|$ determines VSWR and return loss:
</p>
<div class="math-block">
  $$
  \\text{VSWR} = \\frac{1 + |\\Gamma|}{1 - |\\Gamma|}, \\qquad
  \\text{RL} = -20\\log_{10}|\\Gamma|\\;\\text{(dB)}
  $$
</div>

<h3>3. Impedance Transformation Along the Line</h3>
<p>
  The input impedance looking toward the load at a distance $d$ from the load is:
</p>
<div class="math-block">
  $$
  Z(d) = Z_0 \\frac{Z_L + jZ_0\\tan(\\beta d)}{Z_0 + jZ_L\\tan(\\beta d)}
  $$
</div>
<p>
  The corresponding reflection coefficient rotates along the line:
</p>
<div class="math-block">
  $$
  \\Gamma(d) = \\Gamma_L \\, e^{-2j\\beta d}
  $$
</div>
<p>
  On the Smith chart, this traces a clockwise arc along a constant-$|\\Gamma|$ (constant VSWR)
  circle. Every $\\lambda/2$ the impedance returns to the same point.
</p>

<h3>4. Smith Chart Construction</h3>
<p>
  The Smith chart maps the interior of the unit circle in the complex $\\Gamma$ plane to all
  passive impedances ($r \\ge 0$). Inverting the reflection coefficient formula:
</p>
<div class="math-block">
  $$
  z = r + jx = \\frac{1 + \\Gamma}{1 - \\Gamma}
  $$
</div>
<p>
  Letting $\\Gamma = \\Gamma_r + j\\Gamma_i$ and separating real/imaginary parts yields the
  equations for constant-resistance and constant-reactance circles:
</p>
<div class="math-block">
  $$
  \\left(\\Gamma_r - \\frac{r}{1+r}\\right)^2 + \\Gamma_i^2 = \\left(\\frac{1}{1+r}\\right)^2
  $$
  $$
  (\\Gamma_r - 1)^2 + \\left(\\Gamma_i - \\frac{1}{x}\\right)^2 = \\left(\\frac{1}{x}\\right)^2
  $$
</div>
<p>
  Each normalized resistance $r$ gives a circle centered at $[r/(1+r), 0]$ with radius
  $1/(1+r)$;<br>
  Each normalized reactance $x$ gives a circle centered at $[1, 1/x]$ with radius $1/|x|$.
</p>
<p>Notable points:</p>
<ul>
  <li>$\\Gamma = 0$ (center) &rarr; matched $z = 1$</li>
  <li>$\\Gamma = -1$ (leftmost) &rarr; short circuit $z = 0$</li>
  <li>$\\Gamma = +1$ (rightmost) &rarr; open circuit $z = \\infty$</li>
  <li>Upper half ($\\Gamma_i > 0$) &rarr; inductive ($x > 0$)</li>
  <li>Lower half ($\\Gamma_i < 0$) &rarr; capacitive ($x < 0$)</li>
</ul>

<h3>5. Admittance Mode</h3>
<p>
  Normalized admittance is $y = 1/z = g + jb$. On the Smith chart,
  impedance &harr; admittance corresponds to a $180^\\circ$ rotation about the origin:
</p>
<div class="math-block">
  $$
  \\Gamma_Y = -\\Gamma_Z
  $$
</div>
<p>
  This simulator provides a one-button Z/Y toggle for switching between impedance and
  admittance views.
</p>

<h3>6. Stub Matching Theory</h3>
<p>
  A shunt stub provides a pure reactance (or susceptance) at the connection point.
  In the admittance view:
</p>
<div class="math-block">
  $$
  Y_{\\text{after}} = Y_{\\text{line}} + Y_{\\text{stub}}
  $$
</div>
<p>
  Short-circuited stub: $Z_{\\text{stub}} = j\\tan(\\beta l)$;<br>
  Open-circuited stub: $Z_{\\text{stub}} = -j\\cot(\\beta l)$.
</p>
<p>
  On the Smith chart, a shunt stub moves the impedance along a
  <strong>constant-conductance circle</strong>. The simulator renders this path as a
  green dashed arc at the stub junction.
</p>

<h3>7. Series Inductor</h3>
<p>
  A series inductor adds a positive reactance at the connection point:
</p>
<div class="math-block">
  $$
  Z_{\\text{after}} = Z_{\\text{line}} + j\\beta L
  $$
</div>
<p>
  On the Smith chart, a series inductor moves the impedance along a
  <strong>constant-resistance circle</strong>. The simulator renders this path as an
  orange dashed arc across the inductor pins.
</p>

<h3>8. FDTD Time-Domain Simulation</h3>
<p>
  This simulator uses the <strong>Finite-Difference Time-Domain</strong> (FDTD) method
  to solve the transmission line equations directly in the time domain.
  The line is discretized into $N = 500$ nodes; voltages and currents are updated
  on a staggered grid:
</p>
<div class="math-block">
  $$
  I_k^{n+1} = I_k^n + \\frac{\\Delta t}{\\Delta x}\\left(V_k^n - V_{k+1}^n\\right)
  $$
  $$
  V_k^{n+1} = V_k^n + \\frac{\\Delta t}{\\Delta x}\\left(I_{k-1}^{n+1} - I_k^{n+1}\\right)
  $$
</div>
<p>
  The source uses a matched-source boundary $(Z_s = Z_0)$, and the load termination is
  handled according to $Z_L = R + jX$. Stub and inductor connections introduce
  additional terms in the current and voltage update equations respectively.
</p>

<hr style="border-color: rgba(60,80,160,0.15); margin: 20px 0;">

<p style="text-align:center; font-size:12px; color:#5068a0;">
  📐 Powered by MathJax LaTeX
</p>
`;
}
