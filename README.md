<p align="center">
  <img src="assets/logo-wordmark.svg" alt="DeskSprout" width="460" />
</p>

<p align="center">
  A lightweight, open-source, local-first animated desktop pet &amp; floating island for Windows.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows-10b981?style=flat-square" alt="Platform: Windows" />
  <img src="https://img.shields.io/badge/privacy-local--first-059669?style=flat-square" alt="Local-First" />
  <img src="https://img.shields.io/badge/release-v1.2.3-34d399?style=flat-square" alt="Release: v1.2.3" />
  <img src="https://img.shields.io/badge/license-MIT-64748b?style=flat-square" alt="License: MIT" />
  <a href="https://discord.gg/6cZUxZyX25"><img src="https://img.shields.io/badge/Discord-Join%20Community-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord Community" /></a>
</p>

---

## Preview

| Desktop Pet | Custom Avatar & Gear |
| :---: | :---: |
| <img src="assets/pet-desktop.png" alt="DeskSprout Pet on Desktop" width="400" /> | <img src="assets/pet-with-goggles-desktop.png" alt="DeskSprout Avatar with Glasses" width="400" /> |

| Opt-In Consent Card | Settings Window |
| :---: | :---: |
| <img src="assets/consent-card.png" alt="Opt-In Consent Card" width="400" /> | <img src="assets/settings-daylight.png" alt="DeskSprout Settings Window" width="400" /> |

---

## Privacy First

DeskSprout keeps you company **without watching you**:

- **Local-first storage** — no backend, accounts, telemetry, or analytics. All settings, todos, rules, and activity summaries stay on your device in `userData`.
- **Version-only auto-updater** — packaged builds automatically check [GitHub Releases](https://github.com/ambalavanan-m/desksprout/releases) for new app versions on launch (toggleable in Settings). Zero user activity, file names, or todos are ever sent.
- **Opt-in by default** — activity tracking is **OFF** on first launch until you explicitly enable it.
- **No surveillance** — never captures keystrokes, screenshots, or window titles.
- **Minimal signals** — reads only the active app's **process name** and system idle duration.
- **Always pausable** — Pause / Resume anytime from the system tray or Settings.
- **Sensitive apps excluded** — password managers and finance apps are excluded by default, plus a user-editable exclusion list.

## Features (v1.2.3)

- **Customizable Pet Roster & Human Avatars**
  - Twelve original built-in animated SVG pets: **Sprout**, **Kitty**, **Bunny**, **Robot**, **Male**, **Female**, **Fox**, **Frog**, **Panda**, **Ghost**, **Owlet**, and **Cactus**.
  - Animated Pet Preview Gallery in Settings with a shared expression switcher; includes celebrate, focus-flame, hydrate, thinking, music-bop, and meditate states.
  - Live **Avatar Customizer** for Male/Female avatars: skin tone, 10 hair styles, eye shape/color, facial hair, four outfit and glasses-frame styles, blush, freckles, and mole details. Save up to six local presets or randomize with WCAG 3:1 contrast-checked colors.
  - Optional local **SVG/PNG custom pet import** (max 2 MB per image, saved in `userData/custom-pet.json`), including state folders named `idle.svg`, `coding.svg`, `sleepy.png`, etc. Missing animation files fall back to `idle`; rejected SVGs report a source line/tag and reason. SVG depth, gradient-stop, transform-chain, and element limits guard imports.
  - Hand-crafted inline **SVG sticker packs** (`Botanical`, `Cozy`, `Sparkle`, `Retro Pixel`, `Weather`, `Minimal Mono`, `Off`) with adjustable position and size.
  - Local appearance JSON packs export/import the selected theme, optional custom accent color, and sticker settings. Packs are strictly validated data; they contain no scripts or executable content.
- **Inline Todo List & Walk-In Reminders**
  - Message-style **todo composer** attached directly above the pet with optional due date/time reminders, check-off, and delete (stored locally in SQLite).
  - **Hide-until-reminder mode** (default ON): the pet stays hidden until a task reminder, focus timer, or reaction rule fires, then walks in from the left edge, pauses to remind, and walks out to the right.
- **Top Floating Island (Dynamic Island Style)**
  - Transparent, borderless pill with delayed hover-to-expand, optional always-expanded pin, configurable auto-minimize, and selectable position (**Top Left**, **Top Center**, **Top Right**).
  - Four compact displays: clock with Pomodoro progress ring, media marquee, pet visibility dot, or a minimal pill.
  - Local **Scratchpad / Quick Notes** with auto-save to SQLite, safe Markdown preview, and copy-to-clipboard.
  - Island search also provides a safe arithmetic calculator and common length, mass, temperature, and time conversions without dynamic code execution.
  - Command palette prefixes include `>focus`, `>mute`, `>pet fox`, `>theme ocean-dusk`, and `>todo task`.
  - Choose a target display for the Pet and Island; saved pet placement follows the selected monitor and recovers when displays are unplugged or their resolution/scaling changes.
  - **Quick Pet toggle** to show/hide the pet anytime.
  - Adjust Pet and hover opacity, lock its position, snap to screen edges, and reset placement on each connected display.
  - **Ghost Mode** makes the Pet fully click-through (tray toggle or `Alt+G`); optional fullscreen auto-hide checks foreground window bounds only and never reads titles.
  - Optional gentle horizontal idle roaming with configurable speed and patrol bounds.
  - **Instant Local File Search** over user-selected folders (defaulting to Desktop, Documents, Downloads), with extension filters, folder-exclude globs, configurable scan depth, session-only Recent Files, and **native Windows icons** via `app.getFileIcon`.
  - **Now Playing Media Controls** via Windows SMTC (title, artist, play/pause, previous, next); an optional off-by-default setting lets the pet bop while local media is playing.
  - **Focus / Pomodoro Timer** with configurable focus, short-break, and long-break durations, 25/5, 50/10, and 90/15 presets, optional auto-start, and a daily completed-focus counter. Pause or resume from the system tray.
- **Adaptive resource polling** — foreground-process and media checks share a persistent Windows PowerShell worker instead of repeatedly spawning processes. Choose a 3–15 second polling interval; polling automatically slows on battery, and media checks pause when both the Floating Island and music-bop are disabled.
- **Themes & Glassy UI**
  - 5 curated themes (**Emerald Dark**, **Daylight Light**, **Ocean Dusk**, **Sunset Blossom**, **Midnight Slate**) + **System** auto mode.
  - Toggleable **Glassy UI** frosted-glass styling synced live across Settings, Island, and Pet bubbles.
- **Redesigned Settings**
  - Responsive, keyboard-friendly Settings layout with search, visible focus states, and Compact / Comfortable spacing.
  - Fluent-inspired neutral surfaces with restrained Emerald accents and readable light/dark palettes.
  - Local activity charts switch between 7 and 30 days, show daily Pomodoro goal progress, and include per-day details.
  - Adaptive polling controls and an About-panel resource readout for active polling interval, local database size, file-search cache entries, and app memory.
  - Local loading and save failures provide retry feedback; clearing activity history asks for confirmation.
- **Power Settings & Controls**
  - **English, Hindi, and Gujarati UI** with live language switching in Settings and fallback to English for missing strings.
  - **Launch on Windows startup** toggle (packaged builds).
  - **Global hotkeys**: `Alt+Space` opens the Floating Island, `Alt+P` toggles the Pet, and `Alt+G` toggles Ghost Mode.
  - **Custom Reaction Rules** builder in Settings (strictly validated data-only JSON saved to `userData/custom-rules.json`).
  - **Data controls**: Export local data (todos, summaries, rules) as JSON and clear activity history anytime.
  - **Native Win32 borderless fix** (`stripWin32TitleBar`) eliminating the classic white caption bar on transparent Windows overlays.
  - **New common logo** (geometric emerald squircle sprout mark) across app icon, tray, installer, and Settings header.

## Tech Stack

- **Runtime:** Electron (`45.x`) + `electron-updater`
- **UI:** React 19, TypeScript, Vite 6, Tailwind CSS 4 for Settings, CSS + inline SVG icons/avatars/stickers
- **Persistence:** `sql.js` (WASM SQLite) for activity summaries, Pomodoro session totals, rule cooldowns, todos, and local scratchpad notes; JSON for settings and custom rules
- **Testing:** Vitest
- **Packaging:** `electron-builder` (Windows NSIS installer, GitHub Releases publishing)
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

The installer uses a guided setup flow with the MIT license, a selectable install
location, and Start Menu/Desktop shortcuts. Packaging uses maximum compression
and includes only the English Electron locale to reduce the installer download.

## Scripts

| Command | Description |
| --- | --- |
| `npm run typecheck` | Type-check renderer, shared, main, and preload code |
| `npm test` | Run Vitest unit tests (privacy filter, tracker, rules, validation, file search, SQLite) |
| `npm run build` | Compile main/preload (`tsc`) and bundle renderers (`vite`) into `dist/` |
| `npm start` | Launch the built Electron app |
| `npm run dev` | Build and immediately launch DeskSprout |
| `npm run dist` | Build app and package Windows NSIS installer via `electron-builder` |

## Project Structure

```text
DeskSprout/
├── assets/                 # Emerald squircle logo.svg, wordmark, icon.png, tray-icon.png, icon.ico & preview screenshots
├── data/                   # Bundled categories, exclusions, rules, contributors, locales
├── src/
│   ├── main/
│   │   ├── windows/        # petWindow, islandWindow, settingsWindow, win32Borderless
│   │   ├── database.ts     # SQLite (daily_summary, pomodoro_daily, reaction_log, todos)
│   │   ├── fileSearch.ts   # Cached local file search
│   │   ├── mediaTracker.ts # Windows SMTC media metadata & controls
│   │   ├── powerShellWorker.ts # Persistent, request-driven Windows process/media worker
│   │   ├── updater.ts      # GitHub Releases auto-updater (electron-updater)
│   │   ├── tracker.ts      # Process-only active app + idle polling
│   │   ├── ruleEngine.ts   # Validated JSON reaction rules & cooldowns
│   │   └── ...
│   ├── preload/            # Narrow contextBridge API (window.deskSprout)
│   ├── renderer/
│   │   ├── components/     # Shared inline SVG Icons.tsx
│   │   ├── shared/         # themes.css (5 themes + System + Glassy UI)
│   │   ├── pet/            # PetApp, TodoBubble, SpeechBubble, StickerSvg, pets/ (incl. HumanAvatarSvg)
│   │   ├── island/         # Floating top island (Files, Media, Focus)
│   │   └── settings/       # Full Settings, Avatar Customizer, Rules & Data UI
│   └── shared/             # Shared types and runtime JSON validation
├── tests/                  # Vitest unit tests
├── CONTRIBUTING.md
├── LICENSE
├── electron-builder.yml    # Windows NSIS + GitHub Releases config
└── GEMINI.md               # Architecture & phase log
```

## Roadmap

- [x] **Phase 1:** Electron foundation, transparent click-through pet window, dragging, tray, SVG animations.
- [x] **Phase 2:** Opt-in active process detection, idle detection, privacy filter & unit tests.
- [x] **Phase 3:** Validated JSON rule engine, cooldowns, speech bubbles & default reactions.
- [x] **Phase 4:** Full Settings UI, local SQLite summaries, open-source files & NSIS installer config.
- [x] **v0.2.1:** Win32 borderless transparency fix, emerald logo, inline Todo tracker & walk-in reminders, customizable pets & Male/Female human avatars, SVG icon/sticker packs, Floating Island (native file search icons, SMTC media controls, Pomodoro focus timer, auto-minimize), 5 themes + System + Glassy UI, startup toggle, global hotkeys, custom rules builder, data export/clear & GitHub Releases auto-updater.
- [x] **v1.1.0:** Responsive Tailwind Settings redesign, Fluent-inspired neutral palette, Compact / Comfortable spacing preference, improved local error and retry states, and confirmed history clearing.
- [x] **v1.2.1:** Version bump with updated app metadata, avatar customization presets, custom-pet/sticker/appearance-pack features, localization, pet behavior controls, configurable hotkeys, and database/rule refinements.
- [x] **v1.2.3:** Version bump.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add SVG skins, reaction rules, translations, and tests.

## Community

Join the open-source **DeskSprout Discord** for showcase setups, custom SVG skins, JSON reaction rules, help, and contributor chat:
- https://discord.gg/6cZUxZyX25

## License

[MIT](LICENSE)
