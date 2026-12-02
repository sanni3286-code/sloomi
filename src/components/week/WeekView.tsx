import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { useTodosStore } from '../../store/todosStore';
import { useSessionStore } from '../../store/sessionStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useSettingsStore } from '../../store/settingsStore';
import { getOrderedTasks } from '../../lib/selectors';
import { getIconComponent } from '../../lib/iconLibrary';
import { formatClock } from '../../lib/format';
import { formatMinutes } from '../../lib/akku';
import { WEEKDAY_LABELS, WEEKDAYS } from '../../lib/weekday';
import { PriorityBadge, WaitingBadge } from '../tasks/PriorityControls';
import type { Weekday } from '../../types/models';

const PRIO_RANK: Record<string, number> = { A: 0, B: 1, C: 2 };

interface DayItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  minutes: number;
  priority?: 'A' | 'B' | 'C' | null;
  waiting?: boolean;
  waitingFor?: string | null;
  done: boolean;
}

/**
 * Wochenübersicht: pro Tag die Kalender-Termine und die eingeplanten Aufgaben (Sammelliste + heutiger Plan).
 * Vergangene Tage mit offenen Aufgaben bekommen den Hinweis „neu einplanen“.
 */
export function WeekView({ onReschedule }: { onReschedule: () => void }) {
  const todos = useTodosStore((s) => s.todos);
  const tasks = useSessionStore((s) => s.tasks);
  const weekEvents = useCalendarStore((s) => s.weekEvents);
  const calendarConnected = useSettingsStore((s) => s.settings.googleCalendarConnected);

  const now = new Date();
  const todayIdx = ((now.getDay() + 6) % 7) as Weekday;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - todayIdx);

  const days = useMemo(() => {
    const todaysPlan = getOrderedTasks(tasks).filter((t) => t.status !== 'skipped');
    return WEEKDAYS.map((d) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + d);
      const events = weekEvents
        .filter((e) => {
          const s = new Date(e.start);
          return s.getFullYear() === date.getFullYear() && s.getMonth() === date.getMonth() && s.getDate() === date.getDate();
        })
        .sort((a, b) => +new Date(a.start) - +new Date(b.start));
      const items: DayItem[] = todos
        .filter((t) => t.weekday === d)
        .map((t) => ({ id: t.id, title: t.title, icon: t.icon, color: t.color, minutes: Math.round(t.durationSeconds / 60), priority: t.priority, waiting: t.waiting, waitingFor: t.waitingFor, done: t.completed }));
      if (d === todayIdx) {
        items.unshift(
          ...todaysPlan.map((t) => ({ id: t.id, title: t.title, icon: t.icon, color: t.color, minutes: Math.round(t.durationSeconds / 60), priority: t.priority, done: t.status === 'completed' })),
        );
      }
      items.sort((a, b) => Number(a.done) - Number(b.done) || (PRIO_RANK[a.priority ?? ''] ?? 3) - (PRIO_RANK[b.priority ?? ''] ?? 3));
      const eventMin = events.filter((e) => !e.allDay).reduce((s, e) => s + Math.round((+new Date(e.end) - +new Date(e.start)) / 60000), 0);
      const taskMin = items.filter((i) => !i.done).reduce((s, i) => s + i.minutes, 0);
      const openPast = d < todayIdx ? items.filter((i) => !i.done).length : 0;
      return { d, date, events, items, eventMin, taskMin, openPast };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todos, tasks, weekEvents, todayIdx]);

  return (
    <div className="flex flex-col gap-3">
      {!calendarConnected && (
        <p className="text-[12px] text-[var(--color-text-faint)] text-center">Termine erscheinen hier, wenn dein Kalender verbunden ist.</p>
      )}
      {days.map(({ d, date, events, items, eventMin, taskMin, openPast }) => {
        const isToday = d === todayIdx;
        const past = d < todayIdx;
        const empty = events.length === 0 && items.length === 0;
        return (
          <div
            key={d}
            className="rounded-2xl p-3.5"
            style={{
              background: isToday ? 'var(--color-accent-soft)' : 'var(--color-surface)',
              opacity: past && openPast === 0 ? 0.6 : 1,
            }}
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-semibold text-[var(--color-text)]">{WEEKDAY_LABELS[d]}</span>
              <span className="text-[13px] text-[var(--color-text-muted)]">
                {date.getDate()}.{date.getMonth() + 1}.{isToday ? ' · heute' : ''}
              </span>
              {(taskMin > 0 || eventMin > 0) && (
                <span className="ml-auto text-[12px] text-[var(--color-text-muted)]">
                  {taskMin > 0 && `Aufgaben ${formatMinutes(taskMin)}`}
                  {taskMin > 0 && eventMin > 0 && ' · '}
                  {eventMin > 0 && `Termine ${formatMinutes(eventMin)}`}
                </span>
              )}
            </div>

            {empty && <p className="text-[12px] text-[var(--color-text-faint)] mt-1">Noch nichts geplant.</p>}

            {events.length > 0 && (
              <div className="flex flex-col gap-1 mt-2">
                {events.map((e) => (
                  <div key={e.id} className="flex items-center gap-2 text-[13px] text-[var(--color-text)]">
                    <CalendarDays size={13} className="shrink-0 text-[var(--color-text-muted)]" />
                    <span className="tabular-nums text-[var(--color-text-muted)] w-[42px] shrink-0">{e.allDay ? 'ganzt.' : formatClock(new Date(e.start))}</span>
                    <span className="truncate">{e.title}</span>
                  </div>
                ))}
              </div>
            )}

            {items.length > 0 && (
              <div className="flex flex-col gap-1.5 mt-2">
                {items.map((i) => {
                  const Icon = getIconComponent(i.icon);
                  return (
                    <div key={i.id} className="flex items-center gap-2" style={{ opacity: i.done ? 0.5 : 1 }}>
                      <span className="h-6 w-6 shrink-0 rounded-lg flex items-center justify-center" style={{ background: `${i.color}22` }}>
                        <Icon size={13} color={i.color} />
                      </span>
                      <span className={`flex-1 min-w-0 text-[13px] truncate ${i.done ? 'line-through' : ''} text-[var(--color-text)]`}>{i.title}</span>
                      <PriorityBadge priority={i.priority} />
                      <WaitingBadge waiting={i.waiting} waitingFor={null} />
                      <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums shrink-0">{formatMinutes(i.minutes)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {openPast > 0 && (
              <button onClick={onReschedule} className="mt-2 text-[12px] font-medium text-[#8A4B3E]">
                {openPast === 1 ? '1 Aufgabe' : `${openPast} Aufgaben`} nicht geschafft? Kein Problem, neu einplanen ›
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
