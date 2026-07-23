# ⚡ Transmission Line Impedance Matching Simulator

An interactive **FDTD time-domain simulator** for transmission line impedance matching, featuring a real-time Smith chart and impedance plane visualization.

## Features

- **FDTD Simulation** — Full-wave time-domain simulation on a 500-node transmission line using staggered voltage/current updates
- **Smith Chart** — Real-time reflection coefficient trajectory with Z/Y mode toggle
- **Impedance Plane** — R-X impedance trajectory with auto-scaling
- **Stub Matching** — Shunt stub (short/open) for impedance matching, with constant-conductance arc visualization
- **Series Inductor** — Lumped inductor for reactance compensation, with constant-resistance arc visualization
- **Multiple Wave Envelopes** — Gaussian, Sigmoid, and Step envelope types
- **Transverse/Longitudinal Modes** — Switch between transverse (vertical displacement) and longitudinal (horizontal displacement) waveform display
- **Trace Overlay** — Capture and overlay waveform history to visualize standing wave formation
- **Export/Import** — Save and restore all simulation parameters as JSON
- **Language Switch** — Toggle between Chinese (中文) and English UI

## Usage

### Source Controls (Left Panel)
| Control | Description |
|---|---|
| **频率 ω₀** | Angular frequency of the source signal |
| **振幅** | Source amplitude |
| **宽度 σ** | Gaussian envelope half-width / pulse width |
| **线长** | Normalized physical line length |
| **横波/纵波** | Transverse or longitudinal wave display mode |
| **高斯/Sigmoid/阶跃** | Envelope type (Gaussian / Sigmoid / Step) |

### Load Controls (Right Panel)
| Control | Description |
|---|---|
| **R** | Load resistance (normalized, $r = R/Z_0$) |
| **X** | Load reactance (normalized, $x = X/Z_0$) |

### Stub (短截线)
- Enable/disable toggle
- Short-circuit or open-circuit termination
- Position (distance from load, 0–1)
- Length (normalized physical length)

### Inductor (电感)
- Enable/disable toggle
- Position (distance from load, 0–1)
- Inductance value (normalized)

### Smith Chart
- Z/Y mode toggle (impedance ↔ admittance)
- Continuous Γ trajectory from load to source
- Key point markers (load, stub, inductor, input)
- SWR circle
- Reflection coefficient magnitude and phase annotations

### Info Bar
- **Γ** — Reflection coefficient (magnitude & phase)
- **Return Loss** — $-20\log_{10}|\Gamma|$ dB
- **VSWR** — Voltage Standing Wave Ratio
- **λ** — Wavelength
- **L/λ** — Electrical length

## Theory

The simulator uses the **Finite-Difference Time-Domain (FDTD)** method to solve the telegrapher's equations on a discretized transmission line. The Smith chart maps the complex reflection coefficient $\Gamma = (z-1)/(z+1)$ to the unit circle, providing a graphical tool for impedance matching design.

For detailed mathematical derivations, click **📐 圆图理论** (Smith Chart Theory) in the application header.

## Project Structure

```
├── index.html          # Main HTML with all UI elements
├── css/
│   └── styles.css      # Complete styling
├── js/
│   ├── 01-state.js     # Constants, state variables, DOM references
│   ├── 02-physics.js   # FDTD simulation engine
│   ├── 03-rendering-main.js  # Main wave canvas renderer
│   ├── 04-smith-chart.js     # Smith chart math and rendering
│   ├── 05-impedance-plane.js # Impedance plane renderer
│   ├── 06-controls.js  # Controls, export/import, UI helpers
│   ├── 07-main.js      # Animation loop, resize, initialization
│   ├── 08-guide.js     # Guide and theory modal content
│   ├── 09-i18n.js      # Internationalization (Chinese/English)
│   └── tex-svg.js      # MathJax SVG output engine (local)
└── README.md
```

## Requirements

A modern web browser (Chrome, Firefox, Edge, Safari) with JavaScript enabled.
No external dependencies — MathJax is loaded from CDN only when the Theory modal is opened.

## License

MIT
