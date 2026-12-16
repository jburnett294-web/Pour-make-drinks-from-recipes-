# Pour — Handoff Guide

This file gives another AI editor everything needed to continue the Pour project, with focus on the bartender character art.

## 1. Project summary

- **App:** Pour — a drink recipe and hydration app with a custom bartender creator, profile, shop, friends, and mini games.
- **Stack:** React 19, Vite 8, TanStack Start/Router, Tailwind CSS 4, TypeScript, Capacitor Android, Cloudflare Worker + D1 (`app-site/worker.js`), Vitest + Testing Library, Playwright.
- **Repo:** `jburnett294-web/Pour-make-drinks-from-recipes-`
- **Working branch in this workspace:** `freebuff/ee2823246010507e3f4e2937`
- **Git state:** All work is uncommitted. The bartender art files are new/untracked files. The handoff zip includes them. Commit and push the branch before switching editors, or upload the zip to the other editor.

## 2. Quick start

```bash
# Install dependencies. package-lock.json is out of sync, so npm ci fails.
npm install --no-package-lock --no-audit --no-fund

# Start the app on port 3000
npm run dev

# Type check
npm run typecheck

# Focused tests for the bartender, shop and social screens
npx vitest run src/test/bartender.test.tsx src/test/shop-ui.test.tsx src/test/social.test.ts

# Build the game page
npm run build:game
```

Android build steps are in `BUILD-ANDROID.md`. The APK must always be the public build. Never include developer mode or dev tools in it.

## 3. Project rules (from AGENTS.md)

- This project is connected to Lovable. Do not force push, rebase or amend published history.
- Do not edit `supabase/migrations/` or `drizzle/`.
- Do not edit files marked as automatically generated.
- Keep `LOVABLE_API_KEY` out of browser code.
- Recipe content lives in `src/lib/recipes.ts`. Lock, amount and status rules are pure functions in `src/lib/pour.ts`, tested in `src/test/pour.test.ts`.
- The drink screen is `src/components/pour/PourApp.tsx`, styled by the scoped `.pour` block in `src/styles.css`.
- Selected drink and filter are URL search params on `/`. Signed-in users keep their bar on the server (`app-site/worker.js`, D1). Guests use `localStorage`.
- Never use the `hidden` attribute to toggle things CSS must re-show. Use a class.
- Developer tools sit behind `const devTools = import.meta.env.DEV && DEVELOPER_MODE;` in `src/components/pour/PhoneFrame.tsx`.

## 4. Bartender art system

The art is a flat 2D cartoon drawn as SVG in a `0 0 120 120` viewBox.

### Key files

| File | Purpose |
| --- | --- |
| `src/lib/bartender.ts` | Look schema, option IDs, color gradients, default look, outfits, flair, save/load helpers. |
| `src/components/pour/BartenderAvatar.tsx` | Main avatar component. Composes all layers. Has a `plain` prop for bare-shoulder hair cards. |
| `src/components/pour/bartenderFace.tsx` | `INK` color, `FACE_PATHS`, `FaceLayer` (ears, blush, tiny nose), `GlassesFront`. |
| `src/components/pour/bartenderEyes.tsx` | `OpenEye`, `EyeShines`, 14 eye styles, `Brows`, 11 mouths. |
| `src/components/pour/bartenderHairCore.tsx` | `HAIR_INK`, `HairColors`, `mixHex`, `hairPalette`, `spiralPath`, `Coil`, `CurlPuff`. |
| `src/components/pour/bartenderHairBack.tsx` | Back hair for all 22 styles. |
| `src/components/pour/bartenderHairFrontMale.tsx` | Front hair for the 11 male styles. |
| `src/components/pour/bartenderHairFrontFemaleA.tsx` | Front hair for long, waves, curls, bob, pixie. |
| `src/components/pour/bartenderHairFrontFemaleB.tsx` | Front hair for ponytail, bun, low bun, braids, space buns, afro. |
| `src/components/pour/bartenderHairFront.tsx` | Combines the male and female front hair. |
| `src/components/pour/bartenderHair.tsx` | Re-export hub for hair helpers and layers. |
| `src/components/pour/bartenderCostume.tsx` | `OutfitLayer` (tuxedo, vest, tee, hoodie, denim, apron), `FacialHairFront` (15 styles), `FlairFront`, `FlairBack`. |
| `src/components/pour/BartenderCreator.tsx` | Creator UI. Hair cards use `<BartenderAvatar ... plain />`. |
| `src/styles.css` | Creator styles. The `.bartender-plain-option` rules at the end style the dark rounded-square hair cards and active check mark. |
| `src/test/bartender.test.tsx` | Bartender tests, including the eye-light test. |

### Current geometry and colors

- `INK` / `HAIR_INK`: `#3b2418` (warm dark brown).
- Face: x about 30–90, top y 22, chin y 86–87. Default face is `oval`.
- Eye centers: left `46.8`, right `73.2`, y `52.6`.
- Sclera: rx `7.4`, ry `6.8`. Iris: r `5.35`, dark rim with a warm lower crescent.
- Eye glints: one light source at upper left. Big glint upper-left, small glint lower-right. Both eyes use the same offsets.
- Brows: male width `3.2`, female width `2.4`.
- Mouth: small and centered, default smile at y about 72–77.
- Neck: x `50.6–69.4`, y `80–98.6`.
- Torso: top y about `90.4`, bottom y `122`.
- Hair palette: base from the hair color slider. `light` mixes with `#e8b27a` at 0.34, `glow` with `#f6d3a8` at 0.5, `shade` with `#1c0d07` at 0.3, `deep` with `#160a06` at 0.48.
- Default look: male, oval face, skin tone 34, backdrop tone 0, short hair, hair tone 20, soft eyes, eye tone 8, smile, tuxedo.

### Draw order in `BartenderAvatar`

1. Backdrop circle (flat color) and optional `FlairBack`.
2. `HairBack`.
3. `Neck`.
4. `OutfitLayer` (or `Bust` in `plain` mode).
5. `FaceLayer`.
6. `Brows`.
7. `Eyes` (receives `presentation` for female lashes).
8. `FacialHairFront`.
9. `Mouth`.
10. `HairFront`.
11. `GlassesFront` (skipped when the `shades` flair is active).
12. `FlairFront`.

### How to edit the art

- **Change a face shape:** edit `FACE_PATHS` in `bartenderFace.tsx`.
- **Change eyes:** edit `OpenEye` defaults or the style blocks in `bartenderEyes.tsx`. If you move the eye centers or eye Y, update the `centers` and `eyeY` values in `src/test/bartender.test.tsx`.
- **Change a hair style:** edit the matching block in `bartenderHairBack.tsx` and the matching front file. Keep the hairline above the brows (fringe bottom at y 35–36 or higher) and keep short sideburns ending around y 55.
- **Change the tuxedo or other clothes:** edit `OutfitLayer` in `bartenderCostume.tsx`.
- **Change hair card styling:** edit the `.bartender-plain-option` rules at the end of `src/styles.css`.

## 5. Current state of the art work

The art was rebuilt from scratch to match a flat cartoon reference screenshot:

- Rounder faces, warm tan skin, small ears, tiny nose, small smile.
- Big round white eyes with dark iris, warm lower glow, upper-left glint and small lower-right glint.
- Thinner, cleaner brows. Female characters get small lashes.
- Softer hair shapes with fewer lines and softer highlights. All 22 styles are present.
- Cleaner black tuxedo with white shirt, black bow tie and two buttons. Cleaner vest and other outfits.
- Hair cards show bare-shoulder busts in dark rounded-square tiles with a check mark on the active style.

### Verified

- `npx tsc --noEmit` passes.
- 33 tests pass: `src/test/bartender.test.tsx`, `src/test/shop-ui.test.tsx`, `src/test/social.test.ts`.
- `npm run build:game` passes.
- Checked in the browser: creator page male and female hair tabs, stage preview, and sheets for all faces, eyes, expressions, hair, glasses, facial hair, outfits and flair.

### Not verified

- The web preview and APK were not rebuilt or published after this art change.
- The dark theme was not checked.
- No pixel-by-pixel comparison with the reference screenshot was done.

### Known gaps and next steps

- The app has 11 hair styles per gender. The reference screenshot shows 20 per gender. Add more styles if needed.
- The male `spiky` and `mohawk` styles still look sharper than the soft crops in the reference. They can be softened.
- The `dreadlocks` style reads as a few chunky locs. It can be given more locs if needed.
- `package-lock.json` is out of sync with `package.json`. `npm ci` fails. Use `npm install --no-package-lock` until the lock file is fixed.
- All changes are uncommitted. Commit and push the branch, or move the zip, before switching editors.

## 6. Ready-to-paste prompt for the other AI editor

```text
You are continuing work on the Pour app (React 19 + Vite 8 + TanStack Start/Router + Tailwind 4 + TypeScript, Capacitor Android, Cloudflare Worker + D1 in app-site/worker.js). Read HANDOFF.md and AGENTS.md first.

The bartender creator art is in src/components/pour/:
- BartenderAvatar.tsx composes the avatar (viewBox 0 0 120 120) and has a plain prop for bare-shoulder hair cards.
- bartenderFace.tsx has face shapes, ears, nose and glasses.
- bartenderEyes.tsx has 14 eye styles, brows and 11 mouths. Eye centers are left 46.8, right 73.2, y 52.6. Both eyes use one upper-left light source.
- bartenderHairCore.tsx, bartenderHairBack.tsx, bartenderHairFrontMale.tsx, bartenderHairFrontFemaleA.tsx, bartenderHairFrontFemaleB.tsx, bartenderHairFront.tsx and bartenderHair.tsx hold all 22 hair styles.
- bartenderCostume.tsx has outfits, facial hair and flair.
- BartenderCreator.tsx and the .bartender-plain-option rules at the end of src/styles.css style the hair cards.
- src/test/bartender.test.tsx tests the art and creator.

The goal is to make the characters match the flat cartoon reference screenshot: round friendly faces, big glossy eyes with white sclera and dark iris, one upper-left glint and one small lower-right glint, clean brows, tiny nose, small smile, soft chunky hair with few lines, clean black tuxedo with white shirt and black bow tie, and bare-shoulder busts in dark rounded-square hair cards.

Rules:
- Do not edit supabase/migrations/ or drizzle/.
- Do not force push or rewrite published history.
- Keep the APK as the public build with no dev tools.
- Do not use the hidden attribute for things CSS must show.
- Run npm run typecheck and npx vitest run src/test/bartender.test.tsx src/test/shop-ui.test.tsx src/test/social.test.ts after changes.
- Use npm install --no-package-lock if dependencies are missing because package-lock.json is out of sync.

First inspect the current art and the reference screenshot, then improve any remaining gaps (more hair styles, softer spiky/mohawk shapes, more detailed dreadlocks, dark theme check, rebuild web preview and APK).
```

## 7. Art files changed in this work

- `src/components/pour/BartenderAvatar.tsx`
- `src/components/pour/bartenderFace.tsx`
- `src/components/pour/bartenderEyes.tsx`
- `src/components/pour/bartenderHairCore.tsx`
- `src/components/pour/bartenderHairBack.tsx`
- `src/components/pour/bartenderHairFrontMale.tsx`
- `src/components/pour/bartenderHairFrontFemaleA.tsx`
- `src/components/pour/bartenderHairFrontFemaleB.tsx`
- `src/components/pour/bartenderHairFront.tsx`
- `src/components/pour/bartenderHair.tsx`
- `src/components/pour/bartenderCostume.tsx`
- `src/components/pour/BartenderCreator.tsx`
- `src/styles.css`
- `src/test/bartender.test.tsx`

Temporary art lab files were removed. `vite.config.ts` is back to its normal state.
