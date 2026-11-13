<p align="center">
  <a href="https://ocaq.dev" target="_blank" rel="noopener noreferrer">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://ocaq.dev/logo-white.png">
      <img src="https://ocaq.dev/logo-black.png" alt="Ocaq" width="56" height="56" />
    </picture>
  </a>
</p>

<h1 align="center">Cyber Flight 3D</h1>

<p align="center">
  A 3D WebGL arcade game template built with Three.js and Vite, designed for deployment on <a href="https://ocaq.dev">Ocaq Cloud</a>.
</p>

<p align="center">
  <a href="#overview">Overview</a> &bull;
  <a href="#quick-start">Quick Start</a> &bull;
  <a href="#controls">Controls</a> &bull;
  <a href="#deployment-on-ocaq">Deployment</a> &bull;
  <a href="#project-structure">Project Structure</a>
</p>

---

## Overview

Cyber Flight 3D is a lightweight space runner game template designed as a reference project for hosting WebGL and canvas-based games on Ocaq. It features a procedural 3D world, spacecraft flight physics, synthesized audio, and a minimalist monochrome HUD.

### Highlights

- **Rendering Engine**: Three.js (r170) with ACES Filmic tone mapping, volumetric fog, and dynamic lighting.
- **Flight Mechanics**: Procedural low-poly ship with roll/pitch banking and thruster particle trail systems.
- **Synthesized Audio**: Procedural sound generation via the Web Audio API (engine hum, warp boost, crystal collection, impacts). No external audio assets required.
- **Dual Runtime**: Runs as a standard Vite project (`npm run dev`) or directly in modern browsers via ES module import maps.
- **Responsive**: Adapts to any viewport size, with touch controls for mobile devices.

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm, pnpm, or yarn

### Installation
```bash
npm install
```

### Local Development
```bash
npm run dev
```
Starts the Vite development server at `http://localhost:3000`.

### Production Build
```bash
npm run build
```
Generates an optimized static build in the `dist/` directory.

---

## Controls

| Action | Desktop | Touch / Mobile |
| :--- | :--- | :--- |
| **Steer Spacecraft** | `W`, `A`, `S`, `D` or Arrow Keys | On-screen D-Pad (←, →, ↑, ↓) |
| **Turbo Boost** | `Spacebar` | Boost button |
| **Toggle Audio** | Audio button (top right) | Audio button |

---

## Deployment on Ocaq

1. Push this repository to GitHub (e.g. under the `ocaq-dev` organization).
2. Open the [Ocaq Dashboard](https://ocaq.dev/dashboard/new) and select the repository.
3. The platform automatically detects the project as **HTML5 Game / WebGL**:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Cross-Origin Isolation**: Enabled (`COOP` and `COEP` headers for multi-threaded WebAssembly / SharedArrayBuffer)
   - **Memory**: Dedicated container allocation up to 4 GB
4. Click **Deploy**.

---

## Project Structure

```
webgl-example/
├── index.html          # Entry HTML document and HUD overlay
├── package.json        # Dependencies and build scripts
├── vite.config.js      # Vite bundler configuration
├── public/
│   ├── logo-white.png  # Ocaq mark (dark mode)
│   └── logo-black.png  # Ocaq mark (light mode)
├── src/
│   ├── main.js         # Game loop, state management, and input
│   ├── ship.js         # Spacecraft geometry, physics, and particles
│   ├── world.js        # Starfield, procedural obstacles, and pickups
│   ├── audio.js        # Web Audio API sound synthesizer
│   └── style.css       # Monochrome interface styling
└── README.md
```

---

## License

MIT
