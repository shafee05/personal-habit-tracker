# Personal Habit Tracker

[![CI](https://github.com/shafee05/personal-habit-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/shafee05/personal-habit-tracker/actions/workflows/ci.yml)

A React + TypeScript habit tracker. One list, the same every day: you build
the list of things you want to do each day, tick off what you did, and
tomorrow the same list appears fresh again. A live line graph at the top
shows daily completion over the last 7 / 14 / 30 days, and an Analytics
section turns your own recorded data into real graphs and insights —
moving average, a year heatmap, per-habit statistics, consistency scores,
week-over-week trends and monthly summaries.

No backend, no account, no tracking. All data lives in your browser's
`localStorage` and never leaves your device. The app is also a PWA: it
installs on your phone and opens offline.

## Your day with the app

1. **First run** — three example habits are already there so the graph is
   alive immediately. Keep them, delete them, or add your own: name,
   colour, icon.
2. **Every morning** — the same list appears, fresh and unticked. Tap a
   habit when you do it. It is checked off for that day only; tomorrow
   the same list is back.
3. **The graph moves instantly** — the line at the top and its 7-day
   moving average update the moment you tap, no refresh.
4. **Analytics answers "how am I doing"** — open the Analytics tab for
   your weekly average, consistency, best weekday, year heatmap and
   monthly summary. Everything is computed from your check-ins only.

## How it works

- **One daily list** — add habits (name, colour, icon). The same list
  appears every day, unticked. Tap to check off what you did — for that
  day only.
- **Live line graph** — daily completion % at the top of the page, drawn
  with hand-rolled SVG (no chart library). It updates the instant you
  tick something. Switch between 7 / 14 / 30 days. A dashed line shows
  the 7-day moving average — the trend under the daily noise.
- **Streaks** — current and best streak per habit, computed from real
  check-in history (a missed day breaks the streak).
- **Week view** — this week's grid, tap any past day to check it off.
- **Month calendar** — a grid showing done/missed days, tap a day to see
  and toggle that day's habits.
- **Analytics** — weekly average completion, per-habit statistics (mean,
  median, standard deviation, completion %, streaks, consistency score),
  best day of the week, week-over-week trend, a year heatmap, monthly
  summaries, and insight lines computed from your data (most consistent
  habit, best weekday, and which habit's done-days come with the best
  overall days). Nothing is invented — every number comes from your
  check-ins.
- **Edit & delete** — rename, change colour/icon; delete asks first.
- **Backup & restore** — export data as JSON, import it back. Export the
  full history as CSV (`date, habit, done`) for spreadsheets.
- **Reset all data** — behind a confirmation.
- **Installable (PWA)** — add it to your home screen; a service worker
  caches the app so it opens offline.

## Architecture

The data flows one way, and every step is a pure function of the step
before it:

```mermaid
flowchart LR
    A["Daily list\nhabits: name, colour, icon"] --> B["Check-ins\none tap = one date"]
    B --> C["localStorage\nthe only store"]
    C --> D["Daily series\n% done per day"]
    D --> E["Analytics\naverages, streaks, trends"]
    E --> F["Views\ngraph, heatmap, table"]
    B --> G["CSV export\ndate, habit, done"]

    classDef list fill:#1f1f1f,stroke:#7f1d1d,color:#f5f2ea
    classDef store fill:#7f1d1d,stroke:#e9c46a,color:#ffffff
    classDef calc fill:#1f1f1f,stroke:#333333,color:#f5f2ea
    classDef view fill:#1f1f1f,stroke:#e9c46a,color:#f5f2ea
    class A,B list
    class C store
    class D,E calc
    class F,G view
```

- `src/lib/types.ts` — the Habit model and shared constants
- `src/lib/dates.ts` — local-time date helpers (keys are `YYYY-MM-DD`)
- `src/lib/analytics.ts` — streaks, completion rates, daily series,
  weekday averages, moving average, median / standard deviation,
  consistency score, week-over-week, monthly summary, correlation
  insight — all pure functions, all covered by `analytics.test.ts`
- `src/lib/storage.ts` — localStorage load/save, backup validation, CSV
  export — covered by `storage.test.ts`
- `src/components/` — one file per UI piece (`ProgressChart`,
  `YearHeatmap`, `HabitStatsTable`, `MonthlySummary`, `AnalyticsPanel`,
  `WeekView`, `MonthView`, `HabitCard`, `HabitForm`, `ConfirmDialog`)
- `public/` — PWA manifest, icons, and the offline service worker
- `.github/workflows/ci.yml` — install, lint, test, build on every push

State lives in one place (`App` holds the habits array) and every view
derives from it during render — no duplicated state, no effect-driven
copies. Analytics are computed from the same state the list shows, so
the graph, the table and the heatmap can never disagree.

## How the analytics are computed

Every number comes from recorded check-ins. Days before a habit existed
are left out — never shown as fake zeroes.

- **Daily completion %** — habits done that day ÷ habits scheduled that
  day, × 100.
- **7-day moving average** — trailing average of the last 7 daily
  percentages. The first 6 points have no average yet and are left
  blank, not guessed.
- **Mean / median / std dev** — of daily completion (0 or 100 per day)
  over the last 30 days. Standard deviation is the population one.
- **Consistency score (0–100)** — `mean × (1 − std dev ÷ 100)`. A habit
  done every day scores 100; a habit done on half the days scores 25,
  because the spread itself costs points. Steady beats streaky at the
  same rate.
- **Week over week** — average daily completion of the last 7 days vs
  the 7 days before. A move over 5 points counts as improving or
  declining; anything smaller is steady.
- **Correlation insight** — for each habit, average overall completion
  on days it was done vs days it was skipped (last 30 days). Only
  reported with 2+ habits, 3+ days on each side, and a gap of 10+
  points. This is correlation, not causation: a habit done on good days
  did not necessarily cause them.
- **Streaks** — consecutive done days; today not done yet neither counts
  nor breaks the streak, a missed day does.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build it

```bash
npm run build
npm run preview
```

## Test it

```bash
npm test        # Vitest, unit tests for the analytics and storage logic
npm run lint    # ESLint, flat config
npm run format  # Prettier
```

## Privacy

There is no server, no account and no analytics. Nothing is sent anywhere.
Export a JSON backup any time from the Data menu.

## Tech

Vite + React 19 + TypeScript, plain CSS, hand-rolled SVG charts.
No backend, no dependencies beyond React. PWA via a web app manifest
and a cache-first service worker.
