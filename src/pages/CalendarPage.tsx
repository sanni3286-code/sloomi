import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { useTodosStore } from '../store/todosStore';
import { useSessionStore } from '../store/sessionStore';
import { useCalendarStore } from '../store/calendarStore';
import { useSettingsStore } from '../store/settingsStore';
import { getOrderedTasks } from '../lib/selectors';
import { getIconComponent } from '../lib/iconLibrary';
import { formatClock } from '../lib/format';
import { formatMinutes } from '../lib/akku';
import { addDays, dayLabel, mondayOf, plannedKeyOf, toKey, todayKey } from '../lib/days';
import { PriorityBadge, WaitingBadge } from '../components/tasks/PriorityControls';
import { DayPicker } from '../components/tasks/DayPicker';
import { BottomSheet } from '../components/common/BottomSheet';
import type { CalendarEvent } from '../lib/googleCalendar';
import type { TodoItem } from '../types/models';

const PRIO_RANK: Record<string, number> = { A: 0, B: 1, C: 2 };

interface DayItem {
  id: string;
  todo?: TodoItem;
  title: string;
  icon: string;
  color: string;
  minutes: number;
  priority?: 'A' | 'B' | 'C' | null;
  waiting?: boolean;
  done: boolean;
  dueOnly?: boolean;
}

/** Kalender: Termine aus Google und eingeplante Aufgaben, als Tag oder Woche. */
export function CalendarPage() {
  const todos = useTodosStore((s) => s.todos);
  const updateTodo = useTodosStore((s) => s.updateTodo);
  const tasks = useSessionStore((s) => s.tasks);
  const { weekEvents, weekOffset, setWeekOffset, needsReconnect, trySilentReconnect, connect, loading } = useCalendarStore();
  const connected = useSettingsStore((s) => s.settings.googleCalendarConnected);

  const [mode, setMode] = useState<'day' | 'week'>('day');
  const [dayKey, setDayKey] = useState(todayKey());
  const [moveId, setMoveId] = useState<string | null>(null);
  const moving = moveId ? todos.find((t) => t.id === moveId) ?? null : null;

  const monday = mondayOf(weekOffset);
  const weekKeys = Array.from({ length: 7 }, (_, i) => toKey(addDays(monday, i)));

  const goDay = (delta: number) => {
    const next = toKey(addDays(new Date(`${dayKey}T00:00:00`), delta));
    setDayKey(next);
    const nextMonday = toKey(mondayOf(0));
    const diffWeeks = Math.floor((new Date(`${next}T00:00:00`).getTime() - new Date(`${nextMonday}T00:00:00`).getTime()) / (7 * 864e5));
    if (diffWeeks !== weekOffset) void setWeekOffset(diffWeeks);
  };

  const build = useMemo(() => {
    const today = todayKey();
    const plan = getOrderedTasks(tasks).filter((t) => t.status !== 'skipped');
    return (key: string) => {
      const events = weekEvents
        .filter((e: CalendarEvent) => toKey(new Date(e.start)) === key)
        .sort((a, b) => +new Date(a.start) - +new Date(b.start));
      const items: DayItem[] = todos
        .filter((t) => plannedKeyOf(t) === key)
        .map((t) => ({ id: t.id, todo: t, title: t.title, icon: t.icon, color: t.color, minutes: Math.round(t.durationSeconds / 60), priority: t.priority, waiting: t.waiting, done: t.completed }));
      if (key === today) {
        items.unshift(...plan.map((t) => ({ id: t.id, title: t.title, icon: t.icon, color: t.color, minutes: Math.round(t.durationSeconds / 60), priority: t.priority, done: t.status === 'completed' })));
      }
      // Fristen an diesem Tag, die nicht ohnehin hier eingeplant sind
      for (const t of todos) {
        if (t.dueDate === key && plannedKeyOf(t) !== key && !t.completed) {
          items.push({ id: `due-${t.id}`, todo: t, title: t.title, icon: t.icon, color: t.color, minutes: Math.round(t.durationSeconds / 60), priority: t.priority, waiting: t.waiting, done: false, dueOnly: true });
        }
      }
      items.sort((a, b) => Number(a.done) - Number(b.done) || Number(a.dueOnly) - Number(b.dueOnly) || (PRIO_RANK[a.priority ?? ''] ?? 3) - (PRIO_RANK[b.priority ?? ''] ?? 3));
      const eventMin = events.filter((e) => !e.allDay).reduce((s, e) => s + Math.round((+new Date(e.end) - +new Date(e.start)) / 60000), 0);
      const taskMin = items.filter((i) => !i.done && !i.dueOnly).reduce((s, i) => s + i.minutes, 0);
      return { events, items, eventMin, taskMin };
    };
  }, [todos, tasks, weekEvents]);

  const DayCard = ({ k, big }: { k: string; big?: boolean }) => {
    const { events, items, eventMin, taskMin } = build(k);
    const isToday = k === todayKey();
    const past = k < todayKey();
    const empty = events.length === 0 && items.length === 0;
    return (
      <div className="rounded-2xl p-3.5" style={{ background: isToday ? 'var(--color-accent-soft)' : 'var(--color-surface)', opacity: past ? 0.65 : 1 }}>
        {!big && (
          <div className="flex items-baseline gap-2">
            <button onClick={() => { setDayKey(k); setMode('day'); }} className="text-[15px] font-semibold text-[var(--color-text)]">
              {dayLabel(k, true)}
            </button>
            {(taskMin > 0 || eventMin > 0) && (
              <span className="ml-auto text-[12px] text-[var(--color-text-muted)]">
                {taskMin > 0 && `Aufgaben ${formatMinutes(taskMin)}`}
                {taskMin > 0 && eventMin > 0 && ' · '}
                {eventMin > 0 && `Termine ${formatMinutes(eventMin)}`}
              </span>
            )}
          </div>
        )}
        {big && (taskMin > 0 || eventMin > 0) && (
          <p className="text-[12px] text-[var(--color-text-muted)] mb-1">
            {taskMin > 0 && `Aufgaben ${formatMinutes(taskMin)}`}
            {taskMin > 0 && eventMin > 0 && ' · '}
            {eventMin > 0 && `Termine ${formatMinutes(eventMin)}`}
          </p>
        )}
        {empty && <p className="text-[12px] text-[var(--color-text-faint)] mt-1">Noch nichts geplant.</p>}

        {events.length > 0 && (
          <div className={`flex flex-col ${big ? 'gap-2' : 'gap-1'} mt-2`}>
            {events.map((e) => (
              <div key={e.id} className={`flex items-center gap-2 ${big ? 'text-[15px]' : 'text-[13px]'} text-[var(--color-text)]`}>
                <CalendarDays size={big ? 15 : 13} className="shrink-0 text-[var(--color-text-muted)]" />
                <span className="tabular-nums text-[var(--color-text-muted)] w-[86px] shrink-0">
                  {e.allDay ? 'ganztägig' : `${formatClock(new Date(e.start))}${big ? `–${formatClock(new Date(e.end))}` : ''}`}
                </span>
                <span className="truncate">{e.title}</span>
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className={`flex flex-col ${big ? 'gap-2' : 'gap-1.5'} mt-2`}>
            {items.map((i) => {
              const Icon = getIconComponent(i.icon);
              return (
                <button
                  key={i.id}
                  onClick={() => i.todo && setMoveId(i.todo.id)}
                  className="flex items-center gap-2 text-left"
                  style={{ opacity: i.done ? 0.5 : 1 }}
                  disabled={!i.todo}
                >
                  <span className="h-6 w-6 shrink-0 rounded-lg flex items-center justify-center" style={{ background: `${i.color}22` }}>
                    {i.dueOnly ? <Flag size={12} color="#8A4B3E" /> : <Icon size={13} color={i.color} />}
                  </span>
                  <span className={`flex-1 min-w-0 ${big ? 'text-[15px]' : 'text-[13px]'} truncate ${i.done ? 'line-through' : ''} text-[var(--color-text)]`}>
                    {i.dueOnly ? `Frist: ${i.title}` : i.title}
                  </span>
                  <PriorityBadge priority={i.priority} />
                  <WaitingBadge waiting={i.waiting} waitingFor={null} />
                  {!i.dueOnly && <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums shrink-0">{formatMinutes(i.minutes)}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 pb-24">
      <div className="px-5 pt-6 safe-top">
        <h1 className="text-[26px] font-semibold text-[var(--color-text)] text-center mt-4">Kalender</h1>
        <div className="flex bg-[var(--color-surface)] rounded-2xl p-1 mt-4">
          {(['day', 'week'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className="flex-1 py-2.5 rounded-xl text-[14px] font-medium"
              style={{ background: mode === m ? 'var(--color-accent)' : 'transparent', color: mode === m ? 'var(--color-on-accent)' : 'var(--color-text-muted)' }}
            >
              {m === 'day' ? 'Tag' : 'Woche'}
            </button>
          ))}
        </div>

        {(!connected || needsReconnect) && (
          <div className="rounded-2xl bg-[var(--color-surface)] px-4 py-3 mt-3 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[var(--color-text-muted)]">{connected ? 'Kalender kurz neu verbinden, dann siehst du deine Termine.' : 'Verbinde deinen Kalender, um Termine zu sehen.'}</span>
            <button onClick={() => void (connected ? trySilentReconnect() : connect())} className="text-[13px] font-medium text-[var(--color-on-accent)] shrink-0" disabled={loading}>
              {connected ? 'Verbinden' : 'Kalender verbinden'}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between mt-4 mb-3">
          <button onClick={() => (mode === 'day' ? goDay(-1) : void setWeekOffset(weekOffset - 1))} className="h-9 w-9 rounded-full bg-[var(--color-surface)] flex items-center justify-center" aria-label="Zurück">
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => {
              setDayKey(todayKey());
              void setWeekOffset(0);
            }}
            className="text-[15px] font-semibold text-[var(--color-text)]"
          >
            {mode === 'day'
              ? dayLabel(dayKey, true)
              : `${monday.getDate()}.${monday.getMonth() + 1}. – ${addDays(monday, 6).getDate()}.${addDays(monday, 6).getMonth() + 1}.${weekOffset === 0 ? ' · diese Woche' : weekOffset === 1 ? ' · nächste Woche' : ''}`}
          </button>
          <button onClick={() => (mode === 'day' ? goDay(1) : void setWeekOffset(weekOffset + 1))} className="h-9 w-9 rounded-full bg-[var(--color-surface)] flex items-center justify-center" aria-label="Weiter">
            <ChevronRight size={18} />
          </button>
        </div>

        {mode === 'day' ? (
          <DayCard k={dayKey} big />
        ) : (
          <div className="flex flex-col gap-3">
            {weekKeys.map((k) => (
              <DayCard key={k} k={k} />
            ))}
          </div>
        )}
        <p className="text-[11px] text-[var(--color-text-faint)] text-center mt-3">Tipp: Aufgabe antippen, um sie auf einen anderen Tag zu schieben.</p>
      </div>

      <BottomSheet open={Boolean(moving)} onClose={() => setMoveId(null)} title="Auf welchen Tag schieben?">
        {moving && (
          <div className="flex flex-col gap-2">
            <p className="text-[14px] font-medium text-[var(--color-text)]">{moving.title}</p>
            <DayPicker
              title="Neuer Tag"
              value={plannedKeyOf(moving)}
              onChange={(k) => {
                void updateTodo(moving.id, { ...moving, weekday: null, plannedDate: k });
                setMoveId(null);
              }}
            />
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
