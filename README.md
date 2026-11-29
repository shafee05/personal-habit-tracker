# Personal Habit Tracker

A React + TypeScript habit tracker. One list, the same every day: you build
the list of things you want to do each day, tick off what you did, and
tomorrow the same list appears fresh again. A live line graph at the top
shows daily completion over the last 7 / 14 / 30 days, and an Analytics
section turns your own recorded data into real graphs and insights.

No backend, no account, no tracking. All data lives in your browser's
`localStorage` and never leaves your device.

## How it works

- **One daily list** — add habits (name, colour, icon). The same list
  appears every day, unticked. Tap to check off what you did — for that
  day only.
- **Live line graph** — daily completion % at the top of the page, drawn
  with hand-rolled SVG (no chart library). It updates the instant you
  tick something. Switch between 7 / 14 / 30 days.
- **Streaks** — current and best streak per habit, computed from real
  check-in history (a missed day breaks the streak).
- **Week view** — this week's grid, tap any past day to check it off.
- **Month calendar** — a grid showing done/missed days, tap a day to see
  and toggle that day's habits.
- **Analytics** — weekly average completion, per-habit completion bars,
  best day of the week, current + best streaks, total check-ins, and
  insight lines computed from your data (most consistent habit, best
  weekday). Nothing is invented — every number comes from your check-ins.
- **Edit & delete** — rename, change colour/icon; delete asks first.
- **Backup & restore** — export data as JSON, import it back.
- **Reset all data** — behind a confirmation.
- **First run** — three example habits you can keep or remove.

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

## Privacy

There is no server, no account and no analytics. Nothing is sent anywhere.
Export a JSON backup any time from the Data menu.

## Tech

Vite + React 19 + TypeScript, plain CSS, hand-rolled SVG charts.
No backend, no dependencies beyond React.

## Code layout

- `src/lib/types.ts` — the Habit model and shared constants
- `src/lib/dates.ts` — local-time date helpers
- `src/lib/analytics.ts` — streaks, completion rates, daily series,
  weekday averages, insights (all pure functions)
- `src/lib/storage.ts` — localStorage load/save, backup validation
- `src/components/` — one file per UI piece
