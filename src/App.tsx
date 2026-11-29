import { useEffect, useRef, useState } from 'react';
import type { Habit } from './lib/types';
import { loadHabits, saveHabits, exampleHabits, parseImport, buildCsv } from './lib/storage';
import { todayKey } from './lib/dates';
import HabitCard from './components/HabitCard';
import HabitForm, { habitFormToHabit, type HabitFormData } from './components/HabitForm';
import ProgressChart from './components/ProgressChart';
import WeekView from './components/WeekView';
import MonthView from './components/MonthView';
import AnalyticsPanel from './components/AnalyticsPanel';
import ConfirmDialog from './components/ConfirmDialog';

type View = 'today' | 'week' | 'month' | 'analytics';

export default function App() {
  const [habits, setHabits] = useState<Habit[]>(() => loadHabits());
  const [view, setView] = useState<View>('today');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [deleting, setDeleting] = useState<Habit | null>(null);
  const [showData, setShowData] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmImport, setConfirmImport] = useState<Habit[] | null>(null);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveHabits(habits);
  }, [habits]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const today = todayKey();
  // One list, the same every day: every habit created on or before today
  // appears, fresh and unticked, until it is checked off for that day.
  const todayHabits = habits.filter((h) => today >= h.createdAt);
  const doneToday = todayHabits.filter((h) => h.checkIns.includes(today)).length;
  const todayPct =
    todayHabits.length === 0 ? 0 : Math.round((doneToday / todayHabits.length) * 100);

  function toggleCheck(habitId: string, dateKey: string = today) {
    if (dateKey > today) return;
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const has = h.checkIns.includes(dateKey);
        return {
          ...h,
          checkIns: has ? h.checkIns.filter((d) => d !== dateKey) : [...h.checkIns, dateKey].sort(),
        };
      }),
    );
  }

  function addHabit(data: HabitFormData) {
    setHabits((prev) => [...prev, habitFormToHabit(data)]);
    setShowAdd(false);
    setToast(`Added “${data.name}” to your daily list.`);
  }

  function updateHabit(data: HabitFormData) {
    if (!editing) return;
    setHabits((prev) => prev.map((h) => (h.id === editing.id ? habitFormToHabit(data, h) : h)));
    setEditing(null);
    setToast(`Updated “${data.name}”.`);
  }

  function deleteHabit() {
    if (!deleting) return;
    setHabits((prev) => prev.filter((h) => h.id !== deleting.id));
    setToast(`Deleted “${deleting.name}”.`);
    setDeleting(null);
  }

  function loadExamples() {
    setHabits(exampleHabits());
    setToast('Example habits added — delete any you do not want.');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ version: 1, habits }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habit-tracker-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowData(false);
    setToast('Backup downloaded.');
  }

  function exportCsv() {
    const blob = new Blob([buildCsv(habits, today)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habit-tracker-history-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setShowData(false);
    setToast('History downloaded as CSV.');
  }

  function onImportFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImport(String(reader.result ?? ''));
      if ('error' in result) {
        setToast(result.error);
        return;
      }
      setConfirmImport(result.habits);
    };
    reader.readAsText(file);
  }

  function doImport() {
    if (!confirmImport) return;
    setHabits(confirmImport);
    setConfirmImport(null);
    setShowData(false);
    setToast(`Imported ${confirmImport.length} habit${confirmImport.length === 1 ? '' : 's'}.`);
  }

  function resetAll() {
    setHabits([]);
    try {
      localStorage.removeItem('personal-habit-tracker-v1');
    } catch {
      /* ignore */
    }
    setConfirmReset(false);
    setShowData(false);
    setToast('All data cleared.');
  }

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>🔥 Habit Tracker</h1>
          <p className="subtitle">{todayLabel} · the same list, every day</p>
        </div>
        <button
          className="btn ghost small"
          onClick={() => setShowData(true)}
          aria-label="Data options"
        >
          ⋯ Data
        </button>
      </header>

      <ProgressChart habits={habits} />

      {todayHabits.length > 0 && (
        <div className="today-progress" role="status">
          <span>
            {doneToday} of {todayHabits.length} done today
          </span>
          <span className="progress-track">
            <span className="progress-fill" style={{ width: `${todayPct}%` }} />
          </span>
          <b>{todayPct}%</b>
        </div>
      )}

      <nav className="tabs" aria-label="Views">
        {(
          [
            ['today', 'Today'],
            ['week', 'Week'],
            ['month', 'Month'],
            ['analytics', 'Analytics'],
          ] as [View, string][]
        ).map(([v, label]) => (
          <button
            key={v}
            className={view === v ? 'active' : ''}
            aria-current={view === v ? 'page' : undefined}
            onClick={() => setView(v)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {view === 'today' && (
          <>
            {habits.length === 0 ? (
              <section className="empty-state">
                <p className="empty-emoji">🌱</p>
                <h2>No habits yet</h2>
                <p>
                  Start small. One habit, checked off every day, beats ten habits you forget by
                  Friday. Your list repeats every day — tick off what you did, and tomorrow it is
                  fresh again.
                </p>
                <div className="empty-actions">
                  <button className="btn primary" onClick={() => setShowAdd(true)}>
                    + Add your first habit
                  </button>
                  <button className="btn ghost" onClick={loadExamples}>
                    Load 3 example habits
                  </button>
                </div>
              </section>
            ) : (
              <ul className="habit-list">
                {todayHabits.map((h) => (
                  <HabitCard
                    key={h.id}
                    habit={h}
                    doneToday={h.checkIns.includes(today)}
                    onToggle={(id) => toggleCheck(id)}
                    onEdit={setEditing}
                    onDelete={setDeleting}
                  />
                ))}
              </ul>
            )}
            {habits.length > 0 && (
              <button className="btn primary add-btn" onClick={() => setShowAdd(true)}>
                + Add habit
              </button>
            )}
          </>
        )}

        {view === 'week' && (
          <>
            {habits.length === 0 ? (
              <p className="hint">Add a habit to see your week.</p>
            ) : (
              <WeekView habits={habits} onToggle={toggleCheck} />
            )}
          </>
        )}

        {view === 'month' && (
          <>
            {habits.length === 0 ? (
              <p className="hint">Add a habit to see your month.</p>
            ) : (
              <MonthView habits={habits} onToggle={toggleCheck} />
            )}
          </>
        )}

        {view === 'analytics' && <AnalyticsPanel habits={habits} />}
      </main>

      <footer className="app-footer">
        Your data never leaves this browser. No account, no tracking.
      </footer>

      {showAdd && (
        <div className="modal-overlay" role="presentation" onClick={() => setShowAdd(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="New habit"
            onClick={(e) => e.stopPropagation()}
          >
            <HabitForm onSave={addHabit} onCancel={() => setShowAdd(false)} />
          </div>
        </div>
      )}

      {editing && (
        <div className="modal-overlay" role="presentation" onClick={() => setEditing(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit habit"
            onClick={(e) => e.stopPropagation()}
          >
            <HabitForm initial={editing} onSave={updateHabit} onCancel={() => setEditing(null)} />
          </div>
        </div>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete habit?"
          message={`“${deleting.name}” and its whole history will be gone. This cannot be undone — export a backup first if you want to keep it.`}
          confirmLabel="Delete"
          onConfirm={deleteHabit}
          onCancel={() => setDeleting(null)}
        />
      )}

      {showData && (
        <div className="modal-overlay" role="presentation" onClick={() => setShowData(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Data options"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Your data</h2>
            <p className="hint">
              Everything is stored only in this browser. Export a backup before clearing your
              browser data.
            </p>
            <div className="data-actions">
              <button className="btn primary" onClick={exportData}>
                ⬇ Export backup (JSON)
              </button>
              <button className="btn ghost" onClick={exportCsv}>
                ⬇ Export history (CSV)
              </button>
              <button className="btn ghost" onClick={() => fileRef.current?.click()}>
                ⬆ Import backup (JSON)
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  onImportFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button className="btn danger-outline" onClick={() => setConfirmReset(true)}>
                Reset all data…
              </button>
            </div>
            <div className="form-actions">
              <button className="btn ghost" onClick={() => setShowData(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmReset && (
        <ConfirmDialog
          title="Reset all data?"
          message="This deletes every habit and its whole history from this browser. Export a backup first if you might want it back."
          confirmLabel="Reset everything"
          onConfirm={resetAll}
          onCancel={() => setConfirmReset(false)}
        />
      )}

      {confirmImport && (
        <ConfirmDialog
          title="Import backup?"
          message={`This replaces your current habits with the ${confirmImport.length} habit${confirmImport.length === 1 ? '' : 's'} from the backup file. Your current data will be gone unless you exported it first.`}
          confirmLabel="Import"
          onConfirm={doImport}
          onCancel={() => setConfirmImport(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
