<p align="center">
  <img src="assets/logo-wordmark.svg" alt="DeskSprout" width="460" />
</p>

<p align="center">
  A lightweight, open-source, <strong>100% offline</strong> animated desktop pet for Windows.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows-4ade80?style=flat-square" alt="Platform: Windows" />
  <img src="https://img.shields.io/badge/privacy-100%25%20offline-22c55e?style=flat-square" alt="100% Offline" />
  <img src="https://img.shields.io/badge/status-v0.1.0%20Ready-86efac?style=flat-square" alt="Status: v0.1.0 Ready" />
  <img src="https://img.shields.io/badge/license-MIT-8fa38e?style=flat-square" alt="License: MIT" />
  <a href="https://discord.gg/6cZUxZyX25"><img src="https://img.shields.io/badge/Discord-Join%20Community-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord Community" /></a>
</p>

---

## Privacy First

DeskSprout is designed to keep you company **without watching you**:

- **100% local & offline** — zero backend, accounts, telemetry, analytics, or runtime network requests.
- **Opt-in by default** — tracking is **OFF** on first launch until you explicitly enable it.
- **No surveillance** — never captures keystrokes, screenshots, or window titles.
- **Minimal signals** — reads only the active app's **process name** and system idle duration.
- **Always pausable** — Pause / Resume anytime from the system tray or Settings.
- **Sensitive apps excluded** — password managers and finance apps are excluded by default, plus a user-editable exclusion list.
- **Aggregated local storage** — SQLite (`userData/desksprout.db`) stores only daily category totals and rule cooldown timestamps.

## Features

- Transparent, frameless, always-on-top animated **SVG sprout** character (`SproutSvg`).
- Smart click-through (`setIgnoreMouseEvents(true, { forward: true })`) so empty space never blocks desktop clicks.
- Drag-to-reposition with automatic display-bounds clamping and persistent position in `userData/settings.json`.
- Lightweight CSS animations (breathing, leaf sway, blink, glasses, sleepy, yawn, stretch, wave, happy) with `prefers-reduced-motion` support.
- System tray controls: **Show Pet**, **Hide Pet**, **Pause / Resume Tracking**, **Settings...**, and **Quit DeskSprout**.
- Validated, data-only JSON reaction rules (`data/rules.json`) with configurable cooldowns and speech bubbles.
- Full dark rounded **Settings** window: privacy/consent toggles, pause/resume (synced with tray), pet scale (`0.7x`–`1.6x`), mute toggle, break/session reminder intervals, custom app exclusions manager, 7-day local SQLite summary chart, and contributors panel.
- Local SQLite persistence via `sql.js` (WASM) — zero native build steps required.

## Preview

> *Screenshot / GIF placeholders — add captures after desktop verification.*

| Desktop Pet | First-Run Consent | Settings |
| :---: | :---: | :---: |
| *Coming soon* | *Coming soon* | *Coming soon* |

## Tech Stack

- **Runtime:** Electron (`35.x`)
- **UI:** React 19, TypeScript, Vite 6, plain CSS + inline SVG
- **Persistence:** `sql.js` (WASM SQLite) for aggregated summaries & rule cooldowns; JSON for settings
- **Testing:** Vitest
- **Packaging:** `electron-builder` (Windows NSIS installer)
- **Security:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, strict CSP (`default-src 'self'`), narrow `contextBridge` API

## Development Setup

### Prerequisites
- Windows 10/11 (PowerShell)
- Node.js (tested on `v26.15.0`) and `npm`

### Install & Run

```powershell
npm install
npm run typecheck
npm test
npm run build
npm start
```

### Build Windows Installer

```powershell
npm run dist
```

The NSIS installer is written to `release/`.

### Node v26 / npm 12 Troubleshooting

1. **Install scripts blocked:** npm 12 blocks dependency lifecycle scripts by default. Approve `electron` and `esbuild` before building:
   ```powershell
   npm install-scripts approve electron esbuild
   npm rebuild electron esbuild
   ```
2. **Missing `electron.exe`:** If `electron/install.js` exits early on Node v26 leaving `node_modules/electron/dist/electron.exe` missing, extract the cached zip from `%LOCALAPPDATA%\electron\Cache` into `node_modules\electron\dist` and write `electron.exe` to `node_modules\electron\path.txt`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run typecheck` | Type-check renderer, shared, main, and preload code |
| `npm test` | Run Vitest unit tests (privacy filter, tracker, rules, validation, SQLite) |
| `npm run build` | Compile main/preload (`tsc`) and bundle renderers (`vite`) into `dist/` |
| `npm start` | Launch the built Electron app |
| `npm run dev` | Build and immediately launch DeskSprout |
| `npm run dist` | Build app and package Windows NSIS installer via `electron-builder` |

## Project Structure

```text
DeskSprout/
├── assets/               # logo.svg, logo-wordmark.svg, icon.png, tray-icon.png, icon.ico
├── data/                 # Bundled categories, exclusions, rules, contributors, locales
├── src/
│   ├── main/             # Electron lifecycle, tray, IPC, tracker, rule engine, SQLite DB
│   ├── preload/          # Narrow contextBridge API (window.deskSprout)
│   ├── renderer/
│   │   ├── pet/          # Transparent pet window, SproutSvg, SpeechBubble, consent UI
│   │   └── settings/     # Full dark rounded Settings window
│   └── shared/           # Shared types and runtime JSON validation
├── tests/                # Vitest unit tests
├── CONTRIBUTING.md       # Contributor guide
├── LICENSE               # MIT License
├── electron-builder.yml  # Windows NSIS installer config
└── GEMINI.md             # Architecture & phased implementation plan
```

## Roadmap

- [x] **Phase 1:** Electron foundation, transparent click-through pet window, dragging, tray, SVG animations, logo & icons.
- [x] **Phase 2:** Opt-in active process detection, idle detection, privacy filter & unit tests.
- [x] **Phase 3:** Validated JSON rule engine, cooldowns, speech bubbles & default reactions.
- [x] **Phase 4:** Full Settings UI, local SQLite summaries, `LICENSE`, `CONTRIBUTING.md`, locales, contributors & Windows NSIS installer config.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add SVG skins, reaction rules, translations, and tests.

## Community

Join the open-source **DeskSprout Discord** for showcase setups, custom SVG skins, JSON reaction rules, help, and contributor chat:
- https://discord.gg/6cZUxZyX25

## License

[MIT](LICENSE)
