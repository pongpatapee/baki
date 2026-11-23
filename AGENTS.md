This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building and releasing

Run EAS CLI as `npx eas-cli@latest <command>`. Docs: https://docs.expo.dev/eas/index.md

- **Android release builds are local** (`npm run build:android:local`, or `npm run release:android` to build and submit to Play internal testing). EAS cloud builds on the free tier crash: the Gradle daemon is OOM-killed while compiling Skia/Reanimated/Worklets. Don't retry cloud builds without the `large` resource class (paid).
- **OTA:** `npm run update` publishes JS to channel `production`, Android only (the web export fails on expo-sqlite's wasm).
- **runtimeVersion is a fingerprint.** Changing `app.json`, config plugins, `fingerprint.config.js`, or any native dependency changes it, and installed builds then ignore OTA updates. Such changes need a new build (`npm run release:android`), never just `npm run update`. Check with `npx expo-updates runtimeversion:resolve --platform android`. Don't remove `web` from `app.json` platforms.
- **Never commit** `credentials/` (Play service-account key) or `build/` / `dist/`.
- Full explanation of signing, version codes and the Play/EAS wiring: README "How the release pieces fit together".

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. Baki currently runs fully in Expo Go 58 (`npx expo start --go`); adding a library with native code that Expo Go lacks would require a development build. Local iOS builds currently fail (Xcode 26.1 / Swift 6.2 vs `expo-modules-jsi`).
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Baki project conventions

Baki is a personal, offline-first workout tracker (Hevy without social features). Expo SDK 58, Expo Router (routes in `src/app/`), expo-sqlite + Drizzle ORM, Zustand, victory-native charts.

- **Imports:** use the `@/` alias for `src/` (e.g. `@/components/ui`).
- **UI:** build screens from `src/components/ui.tsx` (Text, Screen, Card, Button, IconButton, TextField, SearchField, Chip, Segmented, ListItem, EmptyState, Stat, Badge, ExerciseAvatar). Colors come from `useTheme()` in `@/theme/AppProviders` — never hardcode colors. Icons: `@expo/vector-icons` Ionicons.
- **Settings:** read with `useSettings()`; write with `setSetting()` from `@/db/repositories/settings`.
- **Database rules (sync-ready):**
  - Schema lives in `src/db/schema.ts`. After changing it run `npm run db:generate` to create a migration; never edit generated migrations.
  - Primary keys: `newId()` from `@/db/ids` (UUIDv7). Seeded exercises use stable `ex_*` slugs.
  - Every row has `createdAt`/`updatedAt`/`deletedAt` (UTC epoch ms). Always bump `updatedAt` on update. **Never hard-delete** — set `deletedAt`, and filter `isNull(deletedAt)` in reads.
  - Canonical units only in storage: kg, seconds, meters. Convert at the UI boundary with `@/domain/units`.
  - **Transactions are synchronous.** drizzle's expo-sqlite `db.transaction()` callback must be sync and use `.run()` / `.get()` / `.all()`; an async callback commits before the awaited statements run. For bulk work use `inSyncTransaction` from `@/db/repositories/bulkTransaction`.
  - **Seed exercises** (`src/db/seed/exercises.ts`): never change an `ex_*` id. Renaming the display name is fine (add it to the `RENAMED` allowlist in `__tests__/seedExercises.test.ts`). After any seed change bump `EXERCISE_SEED_VERSION`, and add new ids to `scripts/exercise-image-map.json` (free-exercise-db id or `null`; run `npm run images:exercises` if non-null).
  - Only `src/db/repositories/*` writes to the database. Screens call repository functions; reactive reads use `useLiveQuery` from `drizzle-orm/expo-sqlite` (it needs the query to be built from `db` in `@/db/client`).
- **Pinned versions:** `victory-native` 42.0.1 with `@shopify/react-native-skia` 2.14.0 (the SDK 58 version). victory-native 43 needs the renamed `react-native-skia` package and causes a duplicate native Skia. Don't upgrade one without the other.
- **Domain logic** (`src/domain`, `src/import`, `src/export`) is pure TypeScript with no React Native imports, and is unit-tested in `__tests__/` with Jest (`npm test`).
- **Checks before declaring done:** `npm run typecheck` and `npm test` must pass.
