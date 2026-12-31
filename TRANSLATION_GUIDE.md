# DeskSprout Contributor Translation Guide

DeskSprout keeps translations in `data/locales/<locale>.json`. English (`en.json`)
is the source catalog; every other catalog must have the same nested keys.

## Contributing a locale

1. Copy `data/locales/en.json` to `data/locales/<language-code>.json` (for example,
   `es.json`, `fr.json`, or `ja.json`).
2. Translate the values without changing keys, JSON structure, or product names.
3. Keep interpolation placeholders exactly as written, such as `{count}`, `{time}`,
   or `{error}`. Do not translate the placeholder names.
4. Put pet reaction copy under `reactions`. Rules in `data/rules.json` can use
   `then.sayKey` to refer to one of these message keys.
5. Add the locale code to `SUPPORTED_LOCALES` in `src/shared/types.ts` and register
   its catalog in `src/shared/i18n.ts`.
6. Run `npm test` and `npm run typecheck` before opening a pull request.

The Settings language selector includes **System language**, which uses the
operating system locale when a matching catalog is available and otherwise falls
back to English.
