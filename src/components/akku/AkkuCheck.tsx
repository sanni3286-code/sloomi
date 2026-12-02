import { useMemo, useState } from 'react';
import { Coffee, MoveRight } from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { useTodosStore } from '../../store/todosStore';
import { useCalendarStore } from '../../store/calendarStore';
import { getOrderedTasks } from '../../lib/selectors';
import { BenSays } from '../ben/BenSays';
import { AKKU_LABELS, assessDay, benMessage, formatMinutes, parseEndTime, type AkkuLevel } from '../../lib/akku';

const KEY = 'ktw-akku';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Guten Morgen';
  if (hour < 18) return 'Hallo';
  return 'Guten Abend';
}
const todayKey = () => new Date().toISOString().slice(0, 10);

interface Stored {
  date: string;
  level: AkkuLevel;
  end: string;
}

function load(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}
function save(v: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* privat/gesperrt: dann eben nur für diese Sitzung */
  }
}

const AKKU_COLORS: Record<AkkuLevel, string> = { 1: '#D9A79B', 2: '#E3C29B', 3: '#D8CB8E', 4: '#A9C8A9', 5: '#8CBD9D' };

/** Kleine Batterie mit 5 Segmenten */
export function Battery({ level, size = 1 }: { level: AkkuLevel; size?: number }) {
  return (
    <span className="inline-flex items-center" style={{ gap: 1 * size }} aria-hidden>
      <span className="inline-flex rounded-[4px] border-2 border-[#303832]" style={{ padding: 2 * size, gap: 2 * size }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className="block rounded-[2px]"
            style={{ width: 5 * size, height: 12 * size, background: i <= level ? AKKU_COLORS[level] : 'transparent' }}
          />
        ))}
      </span>
      <span className="block rounded-r-[2px] bg-[#303832]" style={{ width: 3 * size, height: 7 * size }} />
    </span>
  );
}

export function AkkuCheck() {
  const [stored, setStored] = useState<Stored | null>(() => {
    const s = load();
    return s && s.date === todayKey() ? s : null;
  });
  const [editing, setEditing] = useState(false);
  const [endInput, setEndInput] = useState(() => load()?.end ?? '18:00');

  const tasks = useSessionStore((s) => s.tasks);
  const removeTask = useSessionStore((s) => s.removeTask);
  const addTask = useSessionStore((s) => s.addTask);
  const addTodo = useTodosStore((s) => s.addTodo);
  const events = useCalendarStore((s) => s.events);

  const open = useMemo(() => getOrderedTasks(tasks).filter((t) => t.status === 'idle' || t.status === 'running' || t.status === 'paused'), [tasks]);

  const choose = (level: AkkuLevel) => {
    const v = { date: todayKey(), level, end: endInput };
    save(v);
    setStored(v);
    setEditing(false);
  };

  if (!stored || editing) {
    return (
      <div className="mb-4">
        <BenSays messages={[editing ? 'Wie voll ist dein Akku jetzt?' : `${greeting()}! Wie voll ist dein Akku heute?`]} />
        <div className="rounded-3xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] p-4 mt-1">
        <div className="grid grid-cols-5 gap-2">
          {([1, 2, 3, 4, 5] as AkkuLevel[]).map((l) => (
            <button
              key={l}
              onClick={() => choose(l)}
              className="flex flex-col items-center gap-1.5 py-3 rounded-2xl border"
              style={{
                borderColor: stored?.level === l ? 'var(--color-accent)' : 'var(--color-border)',
                background: stored?.level === l ? 'var(--color-accent-soft)' : 'var(--color-surface-raised)',
              }}
              aria-label={`Akku ${AKKU_LABELS[l]}`}
            >
              <Battery level={l} size={0.8} />
              <span className="text-[10.5px] leading-tight text-[var(--color-text-muted)] text-center">{AKKU_LABELS[l]}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between gap-3 mt-4 text-[14px] text-[var(--color-text)]">
          Bis wann hast du heute Zeit?
          <input
            type="time"
            value={endInput}
            onChange={(e) => {
              setEndInput(e.target.value);
              if (stored) {
                const v = { ...stored, end: e.target.value };
                save(v);
                setStored(v);
              }
            }}
            className="rounded-xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] px-3 py-1.5"
          />
        </label>
        </div>
      </div>
    );
  }

  const now = new Date();
  const a = assessDay(
    stored.level,
    now,
    parseEndTime(now, stored.end),
    open.map((t) => ({ id: t.id, durationSeconds: t.durationSeconds, movable: t.status === 'idle' })),
    events,
  );
  const msg = benMessage(a);
  const tone = a.status === 'zuviel' ? '#D9A79B' : a.status === 'knapp' ? '#E3C29B' : '#8CBD9D';
  const hasPause = open.some((t) => /pause/i.test(t.title));

  const moveToList = async () => {
    for (const id of a.suggestMoveIds) {
      const t = open.find((x) => x.id === id);
      if (!t) continue;
      await addTodo({ title: t.title, durationSeconds: t.durationSeconds, color: t.color, icon: t.icon, weekday: null });
      await removeTask(id);
    }
  };
  const addPause = () => addTask({ title: 'Pause', durationSeconds: 10 * 60, color: '#8CBD9D', icon: 'Coffee', sound: null });

  return (
    <div className="mb-4">
      <BenSays messages={[msg.text, ...(msg.tip ? [msg.tip] : [])]} happy={a.status === 'luft' || a.status === 'passt'} />
      <div className="rounded-3xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] p-4 mt-1">
      <button onClick={() => setEditing(true)} className="flex items-center gap-3 w-full text-left">
        <Battery level={stored.level} />
        <span className="flex-1 text-[14px] text-[var(--color-text)]">
          Akku <b>{AKKU_LABELS[stored.level]}</b> · Zeit bis {stored.end}
        </span>
        <span className="text-[12px] text-[var(--color-text-faint)]">ändern</span>
      </button>

      <div className="mt-3 h-1.5 rounded-full overflow-hidden bg-[var(--color-surface-raised)]" aria-hidden>
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, a.capacityMin ? (a.plannedMin / a.capacityMin) * 100 : 0)}%`, background: tone }} />
      </div>

      <div className="flex justify-between text-[12px] text-[var(--color-text-muted)] mt-3 px-1">
        <span>Geplant: {formatMinutes(a.plannedMin)}</span>
        <span>Gut machbar: {formatMinutes(a.capacityMin)}</span>
        {a.eventsMin > 0 && <span>Termine: {formatMinutes(a.eventsMin)}</span>}
      </div>

      {(a.suggestMoveIds.length > 0 || (!hasPause && a.plannedMin >= 90)) && (
        <div className="flex flex-col gap-2 mt-3">
          {a.suggestMoveIds.length > 0 && (
            <button
              onClick={() => void moveToList()}
              className="flex items-center justify-center gap-2 py-2.5 rounded-2xl text-[13px] font-medium bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text)]"
            >
              <MoveRight size={15} />
              {a.suggestMoveIds.length === 1 ? 'Letzte Aufgabe' : `Letzte ${a.suggestMoveIds.length} Aufgaben`} in die Sammelliste
            </button>
          )}
          {!hasPause && a.plannedMin >= 90 && (
            <button
              onClick={() => void addPause()}
              className="flex items-center justify-center gap-2 py-2.5 rounded-2xl text-[13px] font-medium bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text)]"
            >
              <Coffee size={15} /> 10 Minuten Pause einplanen
            </button>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
