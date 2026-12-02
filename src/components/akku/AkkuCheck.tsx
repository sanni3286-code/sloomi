import { useMemo, useState } from 'react';
import { Check, Coffee, MoveRight, Play, Plus } from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { useTodosStore } from '../../store/todosStore';
import { useCalendarStore } from '../../store/calendarStore';
import { getOrderedTasks } from '../../lib/selectors';
import { BenSays } from '../ben/BenSays';
import { AKKU_LABELS, assessDay, benMessage, formatMinutes, parseEndTime, suggestForToday, type AkkuLevel } from '../../lib/akku';
import { plannedKeyOf, todayKey, tomorrowKey } from '../../lib/days';
import { computePlanningSchedule } from '../../lib/scheduleEngine';
import { formatClock } from '../../lib/format';
import { getIconComponent } from '../../lib/iconLibrary';
import { unlockAudio } from '../../lib/sound';
import { PriorityBadge } from '../tasks/PriorityControls';
import { isSelfCareTitle, selfCareFor } from '../../lib/selfcare';

const KEY = 'ktw-akku';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Guten Morgen';
  if (hour < 18) return 'Hallo';
  return 'Guten Abend';
}

interface Stored {
  date: string;
  level: AkkuLevel;
  end: string;
  /** Vorschlag heute abgelehnt */
  dismissed?: boolean;
  /** Selbstfürsorge-Vorschlag heute abgelehnt */
  selfcareDismissed?: boolean;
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

export function AkkuCheck({ onPlanTasks }: { onPlanTasks: () => void }) {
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
  const todos = useTodosStore((s) => s.todos);
  const removeTodo = useTodosStore((s) => s.removeTodo);
  const startSession = useSessionStore((s) => s.startSession);
  const [unchecked, setUnchecked] = useState<string[]>([]);
  const events = useCalendarStore((s) => s.events);

  const open = useMemo(() => getOrderedTasks(tasks).filter((t) => t.status === 'idle' || t.status === 'running' || t.status === 'paused'), [tasks]);

  const choose = (level: AkkuLevel) => {
    const v = { date: todayKey(), level, end: endInput, dismissed: false, selfcareDismissed: false };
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

  // Bens Vorschlag aus der Sammelliste: was passt heute noch in den Akku?
  const minutesLeft = Math.max(0, a.capacityMin - a.plannedMin);
  const suggestionIds = stored.dismissed
    ? []
    : suggestForToday(
        todos.map((t) => ({ id: t.id, durationSeconds: t.durationSeconds, priority: t.priority, waiting: t.waiting, completed: t.completed, planned: plannedKeyOf(t), dueDate: t.dueDate })),
        minutesLeft,
        todayKey(),
        tomorrowKey(),
      );
  const suggestion = suggestionIds.map((id) => todos.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const chosen = suggestion.filter((t) => !unchecked.includes(t.id));
  const chosenMin = Math.round(chosen.reduce((sum, t) => sum + t.durationSeconds, 0) / 60);
  const suggestMin = Math.round(suggestion.reduce((sum, t) => sum + t.durationSeconds, 0) / 60);
  const acceptSuggestion = async () => {
    for (const t of chosen) {
      await addTask({ title: t.title, priority: t.priority ?? null, durationSeconds: t.durationSeconds, color: t.color, icon: t.icon, sound: null });
      await removeTodo(t.id);
    }
    setUnchecked([]);
  };
  const dismissSuggestion = () => {
    const v = { ...stored, dismissed: true };
    save(v);
    setStored(v);
  };
  const schedule = computePlanningSchedule(now, open);
  // Selbstfürsorge: bei wenig Akku, knappem Plan oder langem Tag einen kleinen Baustein vorschlagen
  const hasSelfCare = open.some((t) => isSelfCareTitle(t.title));
  const wantsSelfCare = stored.level <= 2 || a.status === 'knapp' || a.status === 'zuviel' || a.plannedMin >= 120;
  const selfCare = wantsSelfCare && !hasSelfCare && !stored.selfcareDismissed ? selfCareFor(stored.level, a.freeMin) : [];
  const addSelfCare = (title: string, minutes: number, icon: string) =>
    addTask({ title, durationSeconds: minutes * 60, color: '#8CBD9D', icon, sound: null });
  const dismissSelfCare = () => {
    const v = { ...stored, selfcareDismissed: true };
    save(v);
    setStored(v);
  };
  const tipLine = selfCare.length > 0
    ? (stored.level <= 2 ? 'Dein Akku ist niedrig. Magst du dir heute bewusst etwas Gutes einplanen?' : 'Plan dir zwischendurch auch etwas für dich ein. Das ist kein Luxus, sondern Pflege für deinen Akku.')
    : msg.tip;

  const benLines = [
    msg.text,
    ...(suggestion.length > 0
      ? [`Mein Vorschlag aus deiner Sammelliste: ${suggestion.length === 1 ? 'eine Aufgabe' : suggestion.length + ' Aufgaben'}, zusammen ${formatMinutes(suggestMin)}. Ja oder nein?`]
      : open.length === 0 && todos.filter((t) => !t.completed).length === 0
        ? ['Deine Sammelliste ist leer. Diktier mir einfach, was ansteht.']
        : []),
    ...(tipLine ? [tipLine] : []),
  ];

  return (
    <div className="mb-4">
      <BenSays messages={benLines} happy={a.status === 'luft' || a.status === 'passt'} />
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

      {selfCare.length > 0 && (
        <div className="rounded-3xl bg-[var(--color-accent-soft)] p-4 mt-3">
          <h3 className="text-[15px] font-semibold text-[#303832]">Etwas für dich</h3>
          <p className="text-[12px] text-[#5E625C] mt-0.5">Antippen, dann kommt es in deinen Plan für heute.</p>
          <div className="flex flex-col gap-2 mt-3">
            {selfCare.map((sc) => {
              const Icon = getIconComponent(sc.icon);
              return (
                <button
                  key={sc.title}
                  onClick={() => void addSelfCare(sc.title, sc.minutes, sc.icon)}
                  className="flex items-start gap-3 text-left bg-white/70 rounded-2xl p-2.5 active:scale-[0.99] transition-transform"
                >
                  <span className="h-8 w-8 shrink-0 rounded-xl flex items-center justify-center bg-white">
                    <Icon size={16} color="#5E8A6C" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14px] font-medium text-[#303832]">{sc.title}</span>
                    <span className="block text-[12px] leading-snug text-[#5E625C]">{sc.why}</span>
                  </span>
                  <span className="shrink-0 text-[12px] font-medium text-[#5E8A6C] mt-1">+ {sc.minutes} Min.</span>
                </button>
              );
            })}
          </div>
          <button onClick={dismissSelfCare} className="mt-3 text-[12px] text-[#7D7A72]">
            Heute nicht
          </button>
        </div>
      )}

      {suggestion.length > 0 && (
        <div className="rounded-3xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] p-4 mt-3">
          <h3 className="text-[15px] font-semibold text-[var(--color-text)]">Bens Vorschlag für heute</h3>
          <div className="flex flex-col gap-2 mt-3">
            {suggestion.map((t) => {
              const on = !unchecked.includes(t.id);
              const Icon = getIconComponent(t.icon);
              return (
                <button
                  key={t.id}
                  onClick={() => setUnchecked((u) => (on ? [...u, t.id] : u.filter((x) => x !== t.id)))}
                  className="flex items-center gap-3 text-left"
                  aria-pressed={on}
                >
                  <span className="h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center" style={{ borderColor: '#8CBD9D', background: on ? '#8CBD9D' : 'transparent' }}>
                    {on && <Check size={14} color="white" />}
                  </span>
                  <span className="h-7 w-7 shrink-0 rounded-lg flex items-center justify-center" style={{ background: `${t.color}22` }}>
                    <Icon size={14} color={t.color} />
                  </span>
                  <span className="flex-1 min-w-0 text-[14px] text-[var(--color-text)] truncate" style={{ opacity: on ? 1 : 0.5 }}>{t.title}</span>
                  <PriorityBadge priority={t.priority} compact />
                  <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums shrink-0">{formatMinutes(Math.round(t.durationSeconds / 60))}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={dismissSuggestion} className="flex-1 py-2.5 rounded-2xl text-[14px] font-medium bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
              Nein, danke
            </button>
            <button onClick={() => void acceptSuggestion()} disabled={chosen.length === 0} className="flex-1 py-2.5 rounded-2xl text-[14px] font-semibold bg-[var(--color-accent)] text-[var(--color-on-accent)] disabled:opacity-50">
              Ja, einplanen{chosen.length > 0 ? ` (${formatMinutes(chosenMin)})` : ''}
            </button>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] p-4 mt-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[var(--color-text)]">Heute geplant</h3>
          <button onClick={onPlanTasks} className="flex items-center gap-1 text-[13px] font-medium text-[var(--color-on-accent)]">
            <Plus size={14} /> Aufgaben
          </button>
        </div>
        {open.length === 0 ? (
          <p className="text-[13px] text-[var(--color-text-muted)] mt-2">Noch nichts geplant.</p>
        ) : (
          <>
            <div className="flex flex-col gap-2 mt-3">
              {open.map((t) => {
                const Icon = getIconComponent(t.icon);
                const end = schedule.byId.get(t.id)?.expectedEnd;
                return (
                  <div key={t.id} className="flex items-center gap-3">
                    <span className="h-7 w-7 shrink-0 rounded-lg flex items-center justify-center" style={{ background: `${t.color}22` }}>
                      <Icon size={14} color={t.color} />
                    </span>
                    <span className="flex-1 min-w-0 text-[14px] text-[var(--color-text)] truncate">{t.title}</span>
                    <PriorityBadge priority={t.priority} compact />
                    <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums shrink-0">{end ? `bis ${formatClock(end)}` : formatMinutes(Math.round(t.durationSeconds / 60))}</span>
                  </div>
                );
              })}
            </div>
            <button
              onClick={() => {
                unlockAudio();
                void startSession();
              }}
              className="w-full mt-4 pl-2 pr-5 py-2 rounded-full text-[15px] font-semibold bg-[var(--color-accent)] text-[var(--color-on-accent)] flex items-center gap-3 shadow-[var(--shadow-card)] active:scale-[0.98] transition-transform"
            >
              <span className="h-10 w-10 shrink-0 rounded-full bg-white/85 flex items-center justify-center">
                <Play size={16} fill="currentColor" strokeWidth={0} className="ml-[3px]" />
              </span>
              <span className="flex-1 text-left">Los geht's</span>
              <span className="text-[13px] font-medium opacity-80">fertig gegen {formatClock(schedule.finishAt)}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
