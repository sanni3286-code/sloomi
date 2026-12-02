import { useMemo, useState } from 'react';
import { Plus, CalendarPlus, Check } from 'lucide-react';
import { useTodosStore } from '../../store/todosStore';
import { useSessionStore } from '../../store/sessionStore';
import { getIconComponent } from '../../lib/iconLibrary';
import { formatDurationLong } from '../../lib/format';
import { dayLabel, plannedKeyOf, todayKey } from '../../lib/days';
import { DayPicker } from './DayPicker';
import { BottomSheet } from '../common/BottomSheet';
import { PriorityBadge, WaitingBadge } from './PriorityControls';

const PRIO_RANK: Record<string, number> = { A: 0, B: 1, C: 2 };
import { TodoEditorSheet } from './TodoEditorSheet';
import type { TodoItem } from '../../types/models';

export function TodoSection() {
  const todos = useTodosStore((s) => s.todos);
  const addTodo = useTodosStore((s) => s.addTodo);
  const updateTodo = useTodosStore((s) => s.updateTodo);
  const removeTodo = useTodosStore((s) => s.removeTodo);
  const toggleCompleted = useTodosStore((s) => s.toggleCompleted);
  const addTaskToToday = useSessionStore((s) => s.addTask);

  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const scheduling = scheduleId ? todos.find((t) => t.id === scheduleId) ?? null : null;

  // Einplanen: „Heute“ verschiebt in den Tagesplan, sonst bekommt die Aufgabe einen Tag
  const schedule = async (todo: TodoItem, target: string | null) => {
    if (target === todayKey()) {
      await addTaskToToday({ title: todo.title, priority: todo.priority ?? null, durationSeconds: todo.durationSeconds, color: todo.color, icon: todo.icon, sound: null });
      await removeTodo(todo.id);
    } else {
      await updateTodo(todo.id, { title: todo.title, durationSeconds: todo.durationSeconds, color: todo.color, icon: todo.icon, weekday: null, plannedDate: target, dueDate: todo.dueDate ?? null, priority: todo.priority, waiting: todo.waiting, waitingFor: todo.waitingFor });
    }
    setScheduleId(null);
  };

  const usedColors = todos.map((t) => t.color);
  const editing = editId ? todos.find((t) => t.id === editId) ?? null : null;

  // Gruppen: überfällig, dann nach Datum, zuletzt „noch offen“; innerhalb A vor B vor C
  const groups = useMemo(() => {
    const today = todayKey();
    const byKey = new Map<string, TodoItem[]>();
    for (const t of todos) {
      const k = plannedKeyOf(t);
      const key = k === null ? 'none' : k < today && !t.completed ? 'overdue' : k < today ? 'done-past' : k;
      if (key === 'done-past') continue;
      const list = byKey.get(key) ?? [];
      list.push(t);
      byKey.set(key, list);
    }
    for (const list of byKey.values()) list.sort((a, b) => Number(a.completed) - Number(b.completed) || (PRIO_RANK[a.priority ?? ''] ?? 3) - (PRIO_RANK[b.priority ?? ''] ?? 3));
    const ordered: { key: string; label: string; items: TodoItem[] }[] = [];
    if (byKey.get('overdue')?.length) ordered.push({ key: 'overdue', label: 'Nicht geschafft – neu einplanen', items: byKey.get('overdue')! });
    [...byKey.keys()].filter((k) => k !== 'overdue' && k !== 'none').sort().forEach((k) => ordered.push({ key: k, label: dayLabel(k, true), items: byKey.get(k)! }));
    if (byKey.get('none')?.length) ordered.push({ key: 'none', label: 'Noch offen', items: byKey.get('none')! });
    return ordered;
  }, [todos]);

  return (
    <div className="flex flex-col gap-4">
      {groups.length === 0 && (
        <p className="text-[13px] text-[var(--color-text-muted)] text-center mt-6">Die Sammelliste ist noch leer. Alles raus aus dem Kopf!</p>
      )}

      {groups.map((group) => (
        <div key={group.key}>
          <h3 className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)] mb-2 px-1">
            {group.label}
          </h3>
          <div className="flex flex-col gap-2">
            {group.items.map((todo) => {
              const Icon = getIconComponent(todo.icon);
              return (
                <div key={todo.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface)]">
                  <button
                    onClick={() => void toggleCompleted(todo.id)}
                    className="h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center"
                    style={{ borderColor: todo.color, background: todo.completed ? todo.color : 'transparent' }}
                    aria-label={todo.completed ? 'Als offen markieren' : 'Als erledigt markieren'}
                  >
                    {todo.completed && <Check size={14} color="white" />}
                  </button>

                  <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => setEditId(todo.id)}>
                    <span
                      className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center"
                      style={{ background: `${todo.color}22` }}
                    >
                      <Icon size={16} color={todo.color} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span
                        className={`block text-[14px] font-medium truncate ${todo.completed ? 'line-through text-[var(--color-text-faint)]' : 'text-[var(--color-text)]'}`}
                      >
                        {todo.title}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--color-text-muted)] mt-0.5">
                        <PriorityBadge priority={todo.priority} />
                        {formatDurationLong(todo.durationSeconds)}
                        <WaitingBadge waiting={todo.waiting} waitingFor={todo.waitingFor} />
                        {todo.dueDate && (
                          <span
                            className="px-1.5 py-[1px] rounded-md text-[11px] font-medium"
                            style={todo.dueDate <= todayKey() && !todo.completed ? { background: '#F1D9D2', color: '#8A4B3E' } : { background: '#F1EEE8', color: '#6B675F' }}
                          >
                            bis {dayLabel(todo.dueDate)}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>

                  <button
                    onClick={() => setScheduleId(todo.id)}
                    className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center bg-[var(--color-accent-soft)]"
                    aria-label="Einplanen"
                  >
                    <CalendarPlus size={15} color="var(--color-accent)" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <button
        onClick={() => setAddOpen(true)}
        className="w-full py-3.5 rounded-2xl border border-dashed border-[var(--color-accent)] text-[var(--color-on-accent)] bg-[var(--color-accent-soft)] text-[14px] font-medium flex items-center justify-center gap-2"
      >
        <Plus size={16} /> Aufgabe hinzufügen
      </button>

      <BottomSheet open={Boolean(scheduling)} onClose={() => setScheduleId(null)} title="Wann möchtest du das erledigen?">
        {scheduling && (
          <div className="flex flex-col gap-2">
            <p className="text-[14px] font-medium text-[var(--color-text)] mb-1">{scheduling.title}</p>
            {scheduling.waiting && (
              <p className="text-[12px] text-[var(--color-text-muted)] -mt-1 mb-1">Hinweis: Diese Aufgabe wartet noch{scheduling.waitingFor ? ` auf ${scheduling.waitingFor}` : ''}.</p>
            )}
            <button onClick={() => void schedule(scheduling, todayKey())} className="py-3 rounded-2xl text-[14px] font-medium bg-[var(--color-accent)] text-[var(--color-on-accent)]">
              Heute – in den Tagesplan
            </button>
            <DayPicker title="Oder an einem anderen Tag" value={plannedKeyOf(scheduling)} onChange={(k) => void schedule(scheduling, k)} />
          </div>
        )}
      </BottomSheet>

      <TodoEditorSheet open={addOpen} mode="create" usedColors={usedColors} onClose={() => setAddOpen(false)} onSave={(value) => void addTodo(value)} />

      {editing && (
        <TodoEditorSheet
          open={Boolean(editing)}
          mode="edit"
          usedColors={usedColors}
          initial={editing}
          onClose={() => setEditId(null)}
          onSave={(value) => void updateTodo(editing.id, value)}
          onDelete={() => {
            void removeTodo(editing.id);
            setEditId(null);
          }}
        />
      )}
    </div>
  );
}
