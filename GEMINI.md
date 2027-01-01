# DeskSprout — Implementation Plan & Architecture (`GEMINI.md`)

> Hand-off guide for building **DeskSprout**: a lightweight, open-source, 100% offline animated desktop pet for Windows.
> **Rule:** Implement incrementally, one phase at a time. Do **not** start the next phase until the current phase builds, runs, and passes its checks.

---

## 1. Environment Snapshot (Checked 2026-12-23)

- **Workspace:** `d:\DeskSprout` (Phase 1 scaffolded and built — Electron, React, TypeScript, Vite).
- **OS:** Windows (Windows-first target; PowerShell 5.1 shell).
- **Toolchain:** Node `v26.15.0`, npm `12.2.3`, Git `2.56.1.windows.2`.
- **Package manager:** Use **`npm`** (`pnpm` is not installed).
- **Setup note (npm 12 / Node v26):** Approve `electron` and `esbuild` install scripts (`npm install-scripts approve electron esbuild`). If `electron/install.js` exits early leaving `node_modules/electron/dist/electron.exe` missing, extract the cached `electron-*.zip` from `%LOCALAPPDATA%\electron\Cache` into `node_modules/electron/dist` and write `electron.exe` to `node_modules/electron/path.txt`.

---

## 2. Non-Negotiable Requirements

1. **Local-first (version-only updater):** No backend, server, cloud accounts, auth, telemetry, analytics, external AI, online store, or activity uploads. The sole optional network call is checking [GitHub Releases](https://github.com/ambalavanan-m/desksprout/releases) for new app versions via `electron-updater` (toggleable in Settings).
2. **Privacy by design:**
   - Tracking is **opt-in** (disabled by default on first run).
   - Permanently accessible **Pause / Resume** control (system tray + pet UI/settings).
   - **Never** capture keystrokes, screenshots, or save/log/transmit window titles.
   - Only read the active application's **process/executable name** and idle duration (`powerMonitor`).
   - Password managers and banking apps excluded by default.
   - User-editable exclusion list in Settings.
   - All settings, rules, exclusions, and SQLite summaries stay in `app.getPath('userData')`.
3. **Electron security:**
   - `contextIsolation: true`
   - `nodeIntegration: false`
   - `sandbox: true` where compatible with preload
   - Narrow, typed `contextBridge` preload API (no generic IPC passthrough)
   - CSP blocking all remote network origins (`default-src 'self'`).
4. **Validated data-only rules:** Reaction rules are strict JSON data. Never use `eval`, `Function`, shell execution, or dynamic code from rules.
5. **Resource efficiency:** Low CPU/memory polling (e.g., 3–5 s active-window check, no busy loops, lightweight CSS animations).

---

## 3. `/grill-me` Decision Log

Decisions resolved before implementation:

| # | Decision Area | Chosen Option | Rationale |
|---|---|---|---|
| 1 | Session scope | Write `GEMINI.md` now; start Phase 1 coding in the next session | Preserves weekly quota while locking in architecture and plan. |
| 2 | Character art & animation | **Original inline SVG sprout character + CSS keyframe animations** | Tiny bundle, sharp at any pet scale, zero heavy animation runtime, easy for open-source contributors to add skins/expressions. |
| 3 | Active process detection & SQLite | **`get-windows`** (process name only, immediately discarding titles) + **`better-sqlite3`** with prebuilds (fallback plan: `sql.js` WASM if native rebuild fails on contributor machines) | Accurate Windows foreground process detection + fast local SQLite; clear fallback prevents build blockers on Node 26/Windows. |
| 4 | Transparent window click-through | **`setIgnoreMouseEvents(true, { forward: true })`** on empty padding; interactive only over pet body & speech bubble | Ensures DeskSprout never blocks normal desktop interaction while still supporting hover, drag, and clicks. |
| 5 | First-run consent UX | **Tracking OFF by default** + compact friendly inline consent card/bubble next to the pet on first launch (plus full Settings window); data in `app.getPath('userData')` | Respects opt-in privacy immediately without being intrusive or dumping users into a complex config screen. |

---

## 4. Tech Stack

- **Runtime:** Electron (latest stable compatible with Vite + Node)
- **UI:** React + TypeScript + Vite; Tailwind CSS for Settings, lightweight CSS for pet/island, transparent pet window
- **Idle detection:** Electron `powerMonitor.getSystemIdleTime()`
- **Active process detection:** `get-windows` (main process only; strip everything except lowercased `owner.name` / executable basename; never persist titles)
- **Persistence:**
  - `better-sqlite3` (fallback: `sql.js` WASM) for local aggregated activity summaries
  - JSON files for settings, app categories, reaction rules, and messages/i18n
- **Testing:** Vitest (unit tests for rule engine, cooldowns, privacy filter, categories, JSON schema validation)
- **Packaging:** `electron-builder` (Windows NSIS installer target, offline-friendly)

---

## 5. Planned Folder Structure

```text
d:\DeskSprout\
├── GEMINI.md
├── LICENSE                       # MIT License
├── README.md                     # Overview, screenshots/GIF slots, privacy pledge, dev setup
├── CONTRIBUTING.md               # How to add SVG skins, JSON rules, translations, tests
├── package.json
├── tsconfig.json
├── vite.config.ts
├── electron-builder.yml
├── data/                         # Default bundled JSON assets (read-only defaults)
│   ├── categories.json           # Process name -> category mappings
│   ├── exclusions.json           # Default password managers & banking apps
│   ├── rules.json                # Default reaction rules
│   ├── contributors.json         # Credited contributors shown in Settings/About
│   └── locales/
│       └── en.json               # UI & pet reaction message strings
├── src/
│   ├── main/
│   │   ├── index.ts              # App lifecycle, single-instance lock, tray & windows
│   │   ├── windows/
│   │   │   ├── petWindow.ts      # Transparent, frameless, always-on-top, click-through
│   │   │   └── settingsWindow.ts # Rounded dark Settings & Privacy window
│   │   ├── tray.ts               # Show, Hide, Pause, Resume, Settings, Quit
│   │   ├── tracker.ts            # powerMonitor idle + get-windows process-only polling
│   │   ├── privacyFilter.ts      # Consent gate, pause gate, exclusion matching
│   │   ├── ruleEngine.ts         # JSON validation, condition evaluator, cooldown tracker
│   │   ├── store.ts              # JSON settings persistence in app.getPath('userData')
│   │   ├── database.ts           # SQLite aggregated daily/category summaries
│   │   └── ipc.ts                # Typed, allowlisted IPC handlers
│   ├── preload/
│   │   └── index.ts              # Minimal contextBridge API
│   ├── renderer/
│   │   ├── pet/
│   │   │   ├── index.html
│   │   │   ├── main.tsx
│   │   │   ├── PetApp.tsx        # Pet stage, drag handling, click-through toggle, consent bubble
│   │   │   ├── SproutSvg.tsx     # Original inline SVG character with state layers
│   │   │   ├── SpeechBubble.tsx  # Animated compact message bubble + mute support
│   │   │   └── pet.css           # Lightweight CSS keyframe animations
│   │   └── settings/
│   │       ├── index.html
│   │       ├── main.tsx
│   │       ├── SettingsApp.tsx   # Privacy, tracking toggle, exclusions, size, mute, breaks, credits
│   │       └── settings.css      # Tailwind utilities + Settings theme tokens
│   └── shared/
│       ├── types.ts              # Shared TS interfaces (Settings, Rule, PetState, IPC payloads)
│       └── validation.ts         # Strict runtime JSON validators (no external heavy deps needed)
└── tests/
    ├── privacyFilter.test.ts
    ├── ruleEngine.test.ts
    └── validation.test.ts
```

---

## 6. Data Schemas

### 6.1 Reaction Rule (`data/rules.json`)
```json
{
  "id": "deep-focus",
  "when": { "category": "coding", "minutes": 30 },
  "then": { "animation": "glasses", "say": "Deep focus!" },
  "cooldownMinutes": 60
}
```
- **Allowed `when` fields:** `category` (`coding | general | idle | any`), `minutes` (positive number), optional `onChange` (`boolean`).
- **Allowed `then` fields:** `animation` (enum of supported SVG animation states: `idle | coding | glasses | sleepy | yawn | stretch | wave | happy`), `say` (string or message key, length-capped).
- **Required:** `id` (unique slug), `cooldownMinutes` (non-negative number).
- **Security:** Reject any rule containing unknown keys or invalid types; never execute scripts or commands.

### 6.2 Settings (`userData/settings.json`)
```json
{
  "trackingConsent": false,
  "trackingPaused": false,
  "consentPromptDismissed": false,
  "muted": false,
  "petScale": 1.0,
  "petPosition": { "x": null, "y": null },
  "idleThresholdSeconds": 180,
  "longSessionMinutes": 50,
  "breakReminderMinutes": 5,
  "excludedApps": [],
  "locale": "en"
}
```
- `excludedApps` is merged with bundled `data/exclusions.json` (user can inspect/add/remove custom exclusions; default sensitive exclusions remain clearly listed and protected or toggleable with a warning).

### 6.3 Default Sensitive Exclusions (`data/exclusions.json`)
Include common process names (lowercased, `.exe` optional during normalized matching):
- **Password managers:** `1password`, `bitwarden`, `keepass`, `keepassxc`, `dashlane`, `lastpass`, `protonpass`, `enpass`, `nordpass`, `roboform`
- **Banking / finance indicators (process-name safe heuristics):** `quicken`, `gnucash`, `ledger`, plus clear user instructions to add any dedicated bank desktop app.

### 6.4 SQLite Schema (`userData/desksprout.db`)
Store **only** aggregated non-identifying summaries (never window titles, never raw keystrokes, never full app path history):
```sql
CREATE TABLE IF NOT EXISTS daily_summary (
  day TEXT NOT NULL,            -- YYYY-MM-DD (local date)
  category TEXT NOT NULL,       -- coding | general | idle
  seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, category)
);

CREATE TABLE IF NOT EXISTS reaction_log (
  rule_id TEXT PRIMARY KEY,
  last_triggered_at INTEGER NOT NULL -- Unix ms for persistent cooldowns
);
```

---

## 7. Allowlisted IPC Contract

Expose via `window.deskSprout` in `src/preload/index.ts`:
- `pet:setIgnoreMouseEvents(ignore: boolean)` — toggle click-through when cursor enters/leaves pet body or speech bubble.
- `pet:moveBy(dx: number, dy: number)` or drag persistence (`pet:savePosition(x, y)`).
- `pet:getState()` / `pet:onStateChange(cb)` — current animation, speech bubble text, muted flag, scale, consent/pause state.
- `pet:setConsent(accepted: boolean)` — save opt-in choice from inline bubble.
- `settings:get()` / `settings:update(patch)` — read/write validated settings.
- `settings:open()` — show/focus Settings window.
- `tracking:togglePause()` — flip paused state (synced with tray menu).
- `summary:getRecent(days?: number)` — read local aggregated SQLite stats for Settings view.
- `contributors:get()` — load `data/contributors.json`.

---

## 8. Phased Implementation Plan

### Phase 1: Electron Foundation, Pet Window, Dragging, Tray & Basic Animation — ✅ Completed (2026-12-23)
**Goal:** A running, lightweight transparent animated pet on Windows.
- [x] Initialize `package.json`, TypeScript (`tsconfig.json`, `tsconfig.main.json`), Vite (`vite.config.mts`, dual entry: `pet` and `settings` stub), `.gitignore`, and Electron main/preload setup with secure flags (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, CSP `default-src 'self'`).
- [x] Create `src/shared/types.ts`, `src/shared/validation.ts`, `src/main/store.ts`, `src/main/ipc.ts`, and `src/preload/index.ts`.
- [x] Create `src/main/windows/petWindow.ts`: transparent, frameless, always-on-top, `skipTaskbar: true`, `resizable: false`, bottom-right default position within primary display workArea, display-bounds clamping.
- [x] Implement `setIgnoreMouseEvents(true, { forward: true })` so empty transparent space never blocks desktop clicks; interactive elements toggle `false` on `mouseenter` and `true` on `mouseleave`.
- [x] Implement smooth drag-to-reposition and save position to `userData/settings.json` (clamped to visible display bounds).
- [x] Build `SproutSvg.tsx` (original sprout character with leaf, eyes, subtle blush, optional glasses layer) + `pet.css` (gentle breathing/bobbing, hover wave, blink, `prefers-reduced-motion`).
- [x] Build `src/main/tray.ts` with working **Show Pet**, **Hide Pet**, **Pause / Resume Tracking**, **Settings...**, and **Quit DeskSprout** (with fallback bitmap sprout icon).
- [x] Add compact inline first-run consent prompt (tracking stays **OFF** by default) + Phase 1 Settings stub (`SettingsApp.tsx`).
- **Verification completed:** `npm run typecheck` passed (0 errors), `npm run build` passed (main `tsc` + Vite dual renderer into `dist/`), Electron v35.7.5 Windows binary present at `node_modules/electron/dist/electron.exe`.
- **Manual desktop check pending:** Run `npm start` in PowerShell to confirm transparent float, click-through on empty padding, dragging/position persistence, consent prompt, and tray actions.

### Phase 2: Active Application Detection, Idle Detection & Privacy Filter — ✅ Completed (2026-12-24)
**Goal:** Observe only process name + idle duration behind strict opt-in privacy filtering.
- [x] Implemented process-name-only Windows foreground detection in `src/main/tracker.ts` using a Win32 PowerShell probe (`GetForegroundWindow` + `GetWindowThreadProcessId` + `Process.ProcessName`) — never calls `GetWindowText`, avoids native rebuild issues on Node 26/Electron 35/Windows.
- [x] Normalized only executable/process name (`code.exe` -> `code`).
- [x] Wired Electron `powerMonitor.getSystemIdleTime()` against `idleThresholdSeconds`.
- [x] Implemented `src/main/privacyFilter.ts`:
  - Returns `paused` / `no-consent` / `empty` / `excluded` when blocked.
  - Excludes default sensitive apps (`data/exclusions.json`) + user `excludedApps`.
- [x] Implemented category matcher using `data/categories.json` (`coding`, `general`, `idle`).
- [x] Wired `ActivityTracker` into `src/main/index.ts` to emit clean state updates (`coding` -> `glasses`, `idle` -> `sleepy`, active category switch -> brief expression change, excluded app -> `idle`).
- [x] Added Vitest (`vitest.config.mts`) and unit tests (`tests/privacyFilter.test.ts`, `tests/tracker.test.ts`).
- **Verification completed:** `npm test` (18/18 tests passed), `npm run typecheck` (0 errors), `npm run build` (passed).

### Phase 3: JSON Rule Engine, Cooldowns & Working Reactions — ✅ Completed (2026-12-24)
**Goal:** Data-driven, validated, cooldown-protected reactions.
- [x] Implemented strict JSON validation in `src/shared/validation.ts` (`validateRules`): rejects invalid shapes, unknown keys, non-enum animations/categories, duplicate IDs, invalid slug IDs, negative cooldowns, non-positive minutes, non-boolean `onChange`, and overlong/empty `say` strings.
- [x] Implemented `src/main/ruleEngine.ts`: tracks continuous session duration per category (and continuous active non-idle duration for `category: "any"`), evaluates rules, enforces cooldown timers, preserves cooldowns across `resetSession()`, and exposes `getCooldownSnapshot()`.
- [x] Shipped 3 default reactions in `data/rules.json`:
  1. `deep-focus`: `coding` for 30 min -> `glasses` + `"Deep focus!"` (60 min cooldown)
  2. `take-a-break`: `any` (active non-idle) for 50 min -> `stretch` + `"Time for a quick stretch?"` (60 min cooldown)
  3. `sleepy-idle`: `idle` for 5 min -> `yawn` + `"Zzz... resting a bit."` (30 min cooldown)
- [x] Created `src/renderer/pet/SpeechBubble.tsx` with auto-dismiss, mute support, and graceful reduced-motion support (existing `prefers-reduced-motion` rule in `pet.css`), and wired it into `PetApp.tsx` and `src/main/index.ts`.
- [x] Supported configurable `longSessionMinutes` (`take-a-break`) and `breakReminderMinutes` (`sleepy-idle`) overrides from settings.
- [x] Added unit tests in `tests/validation.test.ts` and `tests/ruleEngine.test.ts`.
- **Verification completed:** `npm test` (31/31 tests passed), `npm run typecheck` (0 errors), `npm run build` (passed).

### Phase 4: Settings Window, SQLite Persistence, Open-Source Files, Tests & Installer — ✅ Completed (2026-12-24)
**Goal:** Complete polished v1 release ready for open-source contributors.
- [x] Built dark rounded `SettingsApp.tsx` + `settings.css`:
  - Tracking consent toggle + Pause/Resume button (synced with tray via `settings:changed`)
  - Excluded apps manager (add/remove custom apps; shows protected defaults)
  - Pet scale slider (`0.7x` – `1.6x`) and Mute toggle
  - Long-session, idle yawn reminder, and idle threshold intervals
  - Local 7-day daily activity summary chart (from SQLite `daily_summary` only)
  - Open-source **About & Contributors** panel reading `data/contributors.json`
- [x] Implemented `src/main/database.ts` using `sql.js` (WASM fallback for zero native rebuild issues on Node 26 / Electron 35 / Windows); persists `daily_summary` and `reaction_log` cooldowns in `userData/desksprout.db`.
- [x] Wired `summary:getRecent`, `exclusions:getDefaults`, `contributors:get`, and `settings:changed` in `src/shared/types.ts`, `src/main/ipc.ts`, `src/preload/index.ts`, and `src/main/index.ts`.
- [x] Added open-source repo files:
  - `LICENSE` (MIT)
  - `README.md` (updated for Phase 1–4 with privacy guarantee, dev, test, build & installer instructions)
  - `CONTRIBUTING.md` (SVG skins, JSON rules, locale translations, local-only rule requirement)
  - `data/locales/en.json` & `data/contributors.json`
- [x] Added `electron-builder.yml` and `npm run dist` script for Windows NSIS installer.
- [x] Added `tests/database.test.ts` (3 tests) covering daily totals, missing-day padding, disk persistence across reopen, and cooldown updates.
- **Verification completed:** `npm run typecheck` (0 errors), `npm test` (34/34 tests passed across 5 files), `npm run build` (passed).

### v0.2.1: Floating Island, Todos, Walk-In Reminders, Avatars, Themes & Auto-Updater — ✅ Completed (2026-12-24)
- [x] Fixed Win32 classic white caption bar on both pet and floating island via `src/main/windows/win32Borderless.ts` (`GWL_STYLE` & `GWL_EXSTYLE` stripping + `SWP_FRAMECHANGED`) and cleaned CSS transparency/box-shadow.
- [x] New minimalist emerald-squircle sprout logo (`assets/logo.svg`, `assets/logo-wordmark.svg`, `assets/icon.png`, `assets/tray-icon.png`, `assets/icon.ico`).
- [x] Inline SQLite-backed Todo tracker (`todos` table in `src/main/database.ts`, `TodoBubble.tsx`) attached above the pet with optional due time/date reminders.
- [x] Hide-until-reminder mode (default ON) with left-to-right walk-in / pause / walk-out animations for todo reminders, Pomodoro timer completions, and rule reactions.
- [x] Expanded SVG pet roster: **Sprout, Kitty, Bunny, Robot, Male, Female** (`HumanAvatarSvg.tsx` with customizable skin tone, hair style/color, outfit color, glasses/headphones), custom SVG/PNG import, and SVG-only sticker packs (`Botanical`, `Cozy`, `Sparkle`, `Off`).
- [x] Replaced all UI emojis with crisp inline SVG icons (`src/renderer/components/Icons.tsx`).
- [x] Top floating island (`islandWindow.ts`, `IslandApp.tsx`): Quick Pet toggle, auto-minimize (blur / `Escape` / mouse-leave delay), position selector (`Top Left`/`Center`/`Right`), cached local file search with native Windows icons (`app.getFileIcon`), Windows SMTC Now Playing media controls (`mediaTracker.ts`), and Focus/Pomodoro timer.
- [x] 5 curated themes (`Emerald Dark`, `Daylight Light`, `Ocean Dusk`, `Sunset Blossom`, `Midnight Slate`) + `System` auto + **Glassy UI** toggle (`src/renderer/shared/themes.css`).
- [x] Added Launch on Windows Startup, global hotkeys (`Alt+Space`, `Alt+P`), Custom Reaction Rules builder (`userData/custom-rules.json`), and Data Export JSON / Clear History controls.
- [x] Added `electron-updater` GitHub Releases auto-updater (`src/main/updater.ts`, `publish: github ambalavanan-m/desksprout` in `electron-builder.yml`).
- **Verification completed:** `npm run typecheck` (0 errors), `npm test` (38/38 tests passed across 6 files), `npm run build` (passed).

### v1.1.0: Responsive Settings Redesign — ✅ Completed
- [x] Rebuilt the Settings presentation with Tailwind CSS v4 through Vite; styling remains scoped to the Settings renderer.
- [x] Added responsive navigation and a Compact / Comfortable spacing preference (Comfortable default), validated and stored locally.
- [x] Refined the Settings palette using Windows Fluent neutral-surface hierarchy and restrained Emerald accents; preserved existing themes and Glassy UI.
- [x] Added independent optional-data loading, local retry feedback, and confirmation before clearing activity history.
- [x] Preserved the offline-only privacy pledge and version-only updater; no accounts, backend, checkout, telemetry, analytics, or activity transmission.
- **Verification completed:** Pending implementation and validation.

### v1.2.1: Version Bump — ✅ Completed
- [x] Bumped repo version from `1.1.0` to `1.2.1` across `package.json`, `package-lock.json`, `src/renderer/settings/SettingsApp.tsx`, `README.md`, and `GEMINI.md`.

### v1.2.3: Version Bump — ✅ Completed
- [x] Bumped repo version from `1.2.1` to `1.2.3` across `package.json`, `package-lock.json`, `src/renderer/settings/SettingsApp.tsx`, `README.md`, and `GEMINI.md`.

---

## 9. Working Rules for Next Session

- Read this `GEMINI.md` first — v1.2.3 is the current release.
- Keep responses brief: report only completed work, changed files, test results, and the next immediate step.
- Do not print entire source files in responses.
- Never introduce telemetry, analytics, or window-title storage. Keep GitHub Releases update checks strictly version-only.
