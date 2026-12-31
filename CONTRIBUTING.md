# Contributing to DeskSprout

Thank you for helping grow **DeskSprout**! Every contribution must preserve the project's core promise:

- **100% local & offline** — no servers, APIs, accounts, telemetry, analytics, external AI, or runtime network requests.
- **Privacy by design** — never capture keystrokes, screenshots, or window titles. Only active process names and idle time are permitted behind opt-in consent and the exclusion filter.
- **Data-only rules** — never use `eval`, `Function`, shell execution, or dynamic code in reaction rules.

## Development Setup

```powershell
npm install
npm run typecheck
npm test
npm run build
npm start
```

> **Note (Node v26 / npm 12):** Approve `electron` and `esbuild` install scripts if prompted (`npm install-scripts approve electron esbuild`).

## Ways to Contribute

### 1. Add SVG Character Skins or Expressions
- Character art lives in `src/renderer/pet/SproutSvg.tsx` and `src/renderer/pet/pets/`; pet selection and gallery entries are wired through `PetCharacter.tsx` and Settings.
- Keep SVGs crisp at `0.7x`–`1.6x` scale and respect `prefers-reduced-motion`.
- Supported animation states are defined in `src/shared/types.ts` (`ANIMATION_STATES`) with lightweight shared CSS keyframes in `src/renderer/pet/pet.css`.

### 2. Add or Tune Reaction Rules
- Edit `data/rules.json` (strictly validated by `validateRules` in `src/shared/validation.ts`).
- Required fields:
  - `id`: unique lowercase slug (`a-z`, `0-9`, `-`, `_`)
  - `when`: `{ "category": "coding" | "general" | "idle" | "any", "minutes": <positive number>, "onChange"?: <boolean> }`
  - `then`: `{ "animation": <AnimationState>, "say": "<string up to 160 chars>" }` or `{ "animation": <AnimationState>, "sayKey": "reactions.messageKey" }`
  - `cooldownMinutes`: non-negative number
- Unknown keys and invalid types are rejected automatically.

#### Example Reaction Rules (Copy-Paste Ready)

```json
[
  {
    "id": "hydration-reminder",
    "when": {
      "category": "any",
      "minutes": 45
    },
    "then": {
      "animation": "stretch",
      "say": "Time for a quick sip of water!"
    },
    "cooldownMinutes": 45
  },
  {
    "id": "eye-rest-20-20-20",
    "when": {
      "category": "coding",
      "minutes": 20
    },
    "then": {
      "animation": "glasses",
      "say": "20-20-20 rule: look 20 feet away for 20 seconds!"
    },
    "cooldownMinutes": 20
  },
  {
    "id": "welcome-back-wave",
    "when": {
      "category": "general",
      "minutes": 1,
      "onChange": true
    },
    "then": {
      "animation": "wave",
      "say": "Welcome back! Ready when you are."
    },
    "cooldownMinutes": 15
  }
]
```

### 3. Add Translations
- Follow the [Contributor Translation Guide](./TRANSLATION_GUIDE.md) to add or update a locale.

### 4. Update App Categories or Default Exclusions
- App categories: `data/categories.json` (process names normalized to lowercase without `.exe`).
- Sensitive exclusions: `data/exclusions.json` (password managers and finance apps).

### 5. Credit Yourself
- Add an entry to `data/contributors.json` in your pull request (name, role, optional note and link).

## Before Opening a Pull Request

1. Run `npm run typecheck` (must pass with 0 errors).
2. Run `npm test` (add unit tests in `tests/` for new logic).
3. Run `npm run build` (must succeed cleanly).
4. Confirm no runtime network calls, telemetry, or window-title reads were introduced.
