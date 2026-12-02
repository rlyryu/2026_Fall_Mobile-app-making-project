# Habit Tracker

@AGENTS.md

Personal Android habit tracker (school project). Expo SDK 58 · expo-router · react-native-paper (MD3) ·
expo-sqlite · date-fns · i18next (ko/en). Must keep running in **Expo Go**: don't add libraries that need a
development build without asking.

## Commands

On Windows, run `npx` from **PowerShell**. In Git Bash it fails with "'node' is not recognized".

```bash
npx expo start                 # dev server (open in Expo Go)
npx tsc --noEmit               # typecheck
npx jest                       # unit tests (npm test)
npx expo lint                  # lint
npx expo-doctor                # dependency/config check
npx expo install <pkg>         # add a dependency (SDK-compatible version)
npx expo export --platform android --output-dir <tmp-dir>   # check that Metro can bundle, no device needed
```

- **Dev dependencies:** PowerShell drops the `"--"` in `npx expo install x "--" --dev`. Install normally, then
  move the package to `devDependencies` and run `npm install`.
- **Before calling a task done:** tsc, jest and lint must all be clean.

## Structure

| Path | Contents |
|---|---|
| `src/app/` | Routes only. `(tabs)/` holds Home (`index`, the main screen: week calendar, day checklist, weekly goals), Month (report), Habits and Settings. Also `habit/new`, `habit/[id]` (detail), `habit/[id]/edit`, `categories`, `archive`, `reorder` |
| `src/lib/` | Pure domain logic with no React or DB, plus `__tests__/`. Most logic belongs here |
| `src/db/` | SQLite schema/migrations, row mappers, query functions (one file per table) |
| `src/hooks/` | `useDbQuery`, `useSettings` (context), `useLogicalToday`, data hooks, write hooks |
| `src/components/` | `common/` (incl. `DayStateMark`, the one visual for a `DayState`), `today/` (Home), `report/`, `habit-detail/` (display-only: data comes in as props), `habits/`, `habit-form/`, `settings/` |
| `src/integrations/` | Auto-check data sources (sleep, screen events): interface, simulated modules, adapters, runner |
| `src/notifications/` | Local notifications (channels, permission, reminders, auto-check notice) |
| `src/export/` | Write a CSV to the cache directory and open the share sheet |
| `docs/` | `auto-check-native.md`: how to swap the simulated sources for the real modules |
| `src/i18n/` | i18next setup and `locales/ko.ts` and `en.ts` |
| `src/constants/theme.ts` | Design tokens (spacing, radius, line width, sizes) |
| `src/constants/tabs.ts` | Bottom tab list. To add a tab, add one entry here plus a route file |
| `src/theme/` | Paper MD3 light/dark theme and the matching navigation theme |

## Date rules (most important)

- **A date is a logical local `YYYY-MM-DD` string (`ISODate`).**
  - Never use `toISOString()`, `new Date('YYYY-MM-DD')`, or any other UTC conversion.
  - Convert with `parseISODate` and `formatISODate`. Do arithmetic with `addDays` and `diffInDays`
    (date-fns calendar-day functions, so DST cannot shift a date).
- **"Today" comes only from `getLogicalDate(now, dayStartHour)`.** In components, use `useLogicalToday()`.
  - `dayStartHour` is a setting (default 0 = midnight). Hours before it belong to the previous day.
- **Week math lives only in `src/lib/week.ts`.**
  - `week_start` (`'sun'` is the default, or `'mon'`) affects only display order and week boundaries.
  - `days_of_week` is always stored as ISO weekdays (1 = Mon … 7 = Sun). Changing `week_start` never rewrites data.
  - Biweekly: the base week is the week containing `start_date`, then steps of 14 days.
- **A habit is active when `start_date <= date < archived_at`.** `archived_at` is a logical date. Logs outside
  the active range are kept but not shown.
- **`created_at` / `updated_at` are epoch-ms metadata.** Never use them for day logic.
- **Tests run in `TZ=America/New_York`** (`jest.global-setup.js`) so DST is exercised. Node on Windows ignores
  changes to `process.env.TZ` made at runtime, so don't switch TZ inside a test.

## Domain rules

- **Completion is never stored on the habit.** Only `habit_logs` rows (one per habit and date) exist, and
  completion is computed from them.
- **A habit's state on a day comes only from `getDayState` (`src/lib/stats.ts`).**
  - The states are done, missed, partial, not_scheduled, future and today_pending.
  - Every screen must use this function so the same habit and day never look different in two places.
  - Render a state with `DayStateMark` (`src/components/common/day-state-mark.tsx`).
  - Rates, streaks and month history are in `stats.ts` too.
- **`at_most`:** no log means "unrecorded" and is never success. A value of 0 is a real record and is kept.
- **`at_least` and check:** 0 means the same as nothing recorded, so writing 0 deletes the log.
  - Exception: unchecking a habit that has an auto rule writes a **manual 0**, so the auto check never
    re-checks a day the user unchecked by hand.
- **Auto checks** (`habits.auto_rule` JSON, check habits only; `src/lib/auto-rule.ts`, `wake-screen.ts`,
  `auto-check.ts`):
  - Evaluated for yesterday and today on launch and on every return to the foreground
    (`src/integrations/run-auto-checks.ts`). Only success is written, as `source = 'auto'` via `setAutoLog`.
  - Any existing log for that day (manual or auto) is final. `setAutoLog` never overwrites a manual row.
  - Sleep and screen data never leave the device: no network calls, no logging.
  - Device sources live behind `src/integrations/` (`getIntegrations()`). **Class version:** always the
    simulated sources (`src/integrations/simulated/`): fake Health Connect + fake usage events that return the
    real modules' shapes and go through the same adapters (`native-shapes.ts`). Status is `ready` with
    `simulated: true`, and the `auto-check` screen shows a demo panel. Swapping in the real modules:
    `docs/auto-check-native.md`. Never import a native module at the top level of a shared file.
- **Weekly goal** (`habits.weekly_goal`, 1-7 or none, any habit type): "at least N times a week", at most the
  number of repeat days. It is judged only by `getWeekResult` / `getWeeklyProgress` and shown in Home's goals
  section. It never changes day states, achievement rates, streaks or reminders: a scheduled day not done is
  still missed. (The old "N times a week" repeat type is gone; migration v5 turned those habits into daily
  habits with a goal.) A quantity habit counts a day when its daily goal is met.
- **Report rate:** `getReportRate` (`src/lib/calendar.ts`) adds up scheduled days across habits.
- **Home** shows today. `‹ ›` can step back to fix past records; the picked day resets to today only when
  the user switches to another tab (opening a habit, the camera or the gallery keeps it). From the top it shows the week's
  calendar (tap a day header to pick the day), that day's checklist and the weekly goals, separated by
  divider lines (`today/week-overview.tsx`). Calendar cells are
  view-only.
- **Habit order** is the user's (`sort_order`, changed by dragging on the `reorder` screen). Home, Habits and the
  reports list habits in that order, not grouped by category.
- **Export** is local and shared through the system share sheet: CSV (`export/share-csv.ts`) and the habit
  detail as a PNG (`export/share-image.ts`, react-native-view-shot; buttons are hidden while capturing).
- **Tapping a habit's name** opens its detail everywhere (`openHabit`). On Home only the checkbox checks.

## Notifications and export

- **Local notifications only** (`src/notifications/`, expo-notifications). No push: Expo Go on Android has no
  push since SDK 53, and there is no server. Every call is best-effort and never throws.
  - Daily reminder: `settings.reminderHour` (null = off). `useReminderSync` re-plans one-shot reminders for
    the next 7 days (`src/lib/reminders.ts`) on launch, foreground, every DB write (debounced) and settings
    change. A finished day gets no reminder. Permission is requested only when the user turns it on.
  - Auto check: `runAutoChecks(..., { onRecorded })` shows an immediate notification per auto record.
  - Both run from `AppServices` (`src/components/app-services.tsx`), mounted once in `_layout`.
- **CSV export** (`src/lib/csv.ts` pure, `src/export/share-csv.ts` file + share sheet, `useCsvExport`):
  all records (Settings) and one month's report (Report tab header). UTF-8 BOM for Excel; cells starting
  with `= + - @` get a leading `'`. Only habit records are exported, never sleep or screen data.

## Data layer

- **Refresh mechanism (no global state library):**
  - Every write function in `src/db/*.ts` calls `notifyDbChanged()`.
  - Reads go through `useDbQuery(query)`, which re-runs the query on every change. `query` must be
    referentially stable: a module-level function, or wrapped in `useCallback`.
- **Schema changes:**
  - Append a migration to `MIGRATIONS` in `src/db/migrations.ts` (the version is tracked in `PRAGMA user_version`).
  - Never edit a migration that has already shipped.
  - Also update `HabitRow` and the mappers in `src/db/mappers.ts`.
- **Foreign keys:**
  - `PRAGMA foreign_keys = ON` is set per connection in `initDatabase`.
  - Deleting a category sets its habits to NULL (uncategorized). Deleting a habit cascades to its logs.
  - Don't use `withExclusiveTransactionAsync`: it opens a new connection where foreign keys are off.

## Routing note

Typed routes list `/habit/[id]` only as a literal path, so `router.push('/habit/5')` fails tsc. Use
`router.push({ pathname: '/habit/[id]', params: { id: String(id) } })`.

## UI rules

- **Design is not final.** Don't hard-code spacing, radius, line widths or sizes; add a token to
  `src/constants/theme.ts`. Colors come from the Paper theme (`useTheme()`) plus each habit's own color.
- **Theme colors:** the user can pick the background and the accent (everything black by default) in
  Settings → Theme (`settings.backgroundColor` / `accentColor`, null = default). The rest of the palette is
  derived in `src/lib/palette.ts` and applied by `createAppTheme`. A custom background can be dark while the
  system is light, so never branch on `useColorScheme()` outside `_layout`.
- **Date picking** uses our own `DatePickerDialog` (`components/common`), not the native picker.
- **Dialogs and messages:** never use `Alert.alert` or other system-styled boxes. Use `useDialogs()`
  (`notify`, `notifyError`, `confirm`), and build every dialog from `AppDialog` + `DialogButtons`
  (`components/common/app-dialog.tsx`) so box and buttons match the design.
- **Custom icons:** the design's own line icons are in `components/common/app-icon.tsx`
  (react-native-svg, included in Expo Go), mirroring the Figma `Icons` frame.
- **Proof photos** (`habit_photos`, migration v4; `src/photos/`, `src/lib/photo.ts`): one per habit and date,
  stored as a 512px center square in the document folder and never uploaded. Added from the Home row's
  camera button (adding one also checks an unchecked check habit; unchecking keeps the photo). The detail
  calendar's gallery toggle shows photos on done days instead of the hatch. Files without a record are swept
  on launch and after deleting a habit.
- **Font:** the system font (Noto Sans KR on Android). A custom Korean font was tried and rolled back.
- **Headers and system bars:** no platform header bar. Pushed screens get the flat `StackHeader`
  (`components/common/app-bar.tsx`) and a bottom inset from the root Stack's `screenOptions`; set only
  `title` / `headerLeft` / `headerRight` per screen. Habit detail draws its own `AppBar` inside the scroll
  view. A screen that hides the header must add the top inset itself.
- **No emoji-capable characters as icons** (arrows etc. render as color emoji on some phones); use icons.
- **No chart libraries.** Draw bars and progress with plain `View`s.
- **Accessibility:**
  - Never show state by color alone. Use filled vs empty shapes.
  - Interactive and stateful elements get accessibility labels.
- **Strings:**
  - Every user-visible string goes through an i18n key in **both** `ko.ts` and `en.ts`. `en` is typed as
    `Translation`, so a missing key fails tsc.
  - User-entered names (habits, categories) are not translated.
- **Text inputs:** don't transform the value inside `onChangeText` (it breaks Korean IME composition).
- **Dialogs:** render them conditionally and initialize their state on mount (no syncing effects).

## Status

- **Done:** M1–M4, patch steps A (Sunday-first weeks, `week.ts`), B (`stats.ts`), C (Report tab:
  Today renamed to Home; the weekly view later moved onto Home), the v4 minimal visual design, and E (habit detail at
  `habit/[id]`, opened from the Habits list; edit is the header pencil).
- **Pending:**
  - Patch D: `step_value` migration and "increment" field. Keep it in its own commit. Its migration comes
    after the weekly-goal one (v5), so it is v6.
  - Daily reminder + auto-check notifications (expo-notifications) and CSV export (expo-sharing,
    expo-file-system): done.
  - Auto check "no phone right after waking up": done for the class version on simulated sources.
    The real modules (Health Connect + local `modules/screen-events`, development build only) are
    documented in `docs/auto-check-native.md` and are NOT to be added unless the user asks: the class
    requires Expo Go.

Update this section when that changes.

## Workflow

The user commits. Don't run `git commit`. Stop after each milestone or patch step, and report a short
summary plus a one-line English commit message.
