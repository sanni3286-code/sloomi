import { useMemo, useState } from 'react';
import { Mic, Plus } from 'lucide-react';
import { useSessionStore } from '../store/sessionStore';
import { usePlansStore } from '../store/plansStore';
import { getOrderedTasks } from '../lib/selectors';
import { computePlanningSchedule, compareToTarget, sumDurations } from '../lib/scheduleEngine';
import { formatClock, formatDurationLong } from '../lib/format';
import { getIconComponent } from '../lib/iconLibrary';
import { Ben } from '../components/ben/Ben';
import { TaskList, type TaskListItem } from '../components/tasks/TaskList';
import { TaskEditorSheet, type TaskEditorValue } from '../components/tasks/TaskEditorSheet';
import { TodoSection } from '../components/tasks/TodoSection';
import { DictationSheet } from '../components/tasks/DictationSheet';
import { useTodosStore } from '../store/todosStore';
import { Play } from 'lucide-react';
import { Button } from '../components/common/Button';
import { BottomSheet } from '../components/common/BottomSheet';
import { unlockAudio } from '../lib/sound';

type TasksView = 'today' | 'todo';

export function TasksPage() {
  const tasks = useSessionStore((s) => s.tasks);
  const addTask = useSessionStore((s) => s.addTask);
  const updateTask = useSessionStore((s) => s.updateTask);
  const removeTask = useSessionStore((s) => s.removeTask);
  const reorderUpcoming = useSessionStore((s) => s.reorderUpcoming);
  const addTemplatesToDraft = useSessionStore((s) => s.addTemplatesToDraft);
  const startSession = useSessionStore((s) => s.startSession);
  const setTargetTime = useSessionStore((s) => s.setTargetTime);
  const session = useSessionStore((s) => s.session);
  const plans = usePlansStore((s) => s.plans);
  const templates = usePlansStore((s) => s.templates);

  const [view, setView] = useState<TasksView>('today');
  const [addOpen, setAddOpen] = useState(false);
  const [dictOpen, setDictOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [planPickerOpen, setPlanPickerOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const ordered = useMemo(() => getOrderedTasks(tasks), [tasks]);
  const openTodos = useTodosStore((s) => s.todos.filter((t) => !t.completed).length);
  const schedule = useMemo(() => computePlanningSchedule(new Date(), ordered), [ordered]);
  const total = sumDurations(ordered);
  const usedColors = ordered.map((t) => t.color);
  const targetDelta = session?.targetTime ? compareToTarget(schedule.finishAt, new Date(session.targetTime)) : null;

  const items: TaskListItem[] = ordered.map((t) => ({
    id: t.id,
    title: t.title,
    icon: t.icon,
    color: t.color,
    durationSeconds: t.durationSeconds,
    priority: t.priority ?? null,
    status: 'upcoming',
    expectedTime: schedule.byId.get(t.id)?.expectedEnd,
    draggable: true,
  }));

  const editingTask = editId ? ordered.find((t) => t.id === editId) ?? null : null;

  return (
    <div className="flex flex-col flex-1 pb-24">
      <div className="px-5 pt-8 safe-top flex items-end gap-3">
        <Ben pose="planning" size={120} className="shrink-0 -mb-1" />
        <div className="pb-3">
          <h1 className="text-[26px] font-semibold text-[var(--color-text)] leading-tight">Aufgaben</h1>
          <p className="text-[14px] text-[var(--color-text-muted)]">{view === 'today' ? 'Was du heute machst' : 'Alles raus aus dem Kopf'}</p>
        </div>
      </div>

      <div className="px-5 mt-4">
        <div className="flex bg-[var(--color-surface)] rounded-2xl p-1">
          {(['today', 'todo'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="flex-1 py-2.5 rounded-xl text-[14px] font-medium transition-colors"
              style={{
                background: view === v ? 'var(--color-accent)' : 'transparent',
                color: view === v ? 'var(--color-on-accent)' : 'var(--color-text-muted)',
              }}
            >
              {v === 'today' ? 'Heute' : 'Sammelliste'}
              <span className="ml-1.5 text-[12px] opacity-70">{v === 'today' ? ordered.length : openTodos}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 mt-3">
        <button
          onClick={() => setDictOpen(true)}
          className="w-full py-3.5 rounded-2xl bg-[var(--color-accent)] text-[var(--color-on-accent)] text-[15px] font-semibold flex items-center justify-center gap-2 shadow-[var(--shadow-card)]"
        >
          <Mic size={18} /> Aufgaben diktieren
        </button>
      </div>
      <DictationSheet open={dictOpen} onClose={() => setDictOpen(false)} defaultDay={view === 'today' ? 'today' : null} />

      <div className="px-5 mt-4 flex-1">
        {view === 'todo' ? (
          <TodoSection />
        ) : (
          <>
            {ordered.length > 0 && (
              <TaskList
                items={items}
                onReorderDraggable={(ids) => void reorderUpcoming(ids)}
                onTapItem={(id) => setEditId(id)}
                onDeleteItem={(id) => void removeTask(id)}
                allowDelete={() => true}
              />
            )}

            <button
              onClick={() => setAddOpen(true)}
              className="w-full mt-3 py-3.5 rounded-2xl border border-dashed border-[var(--color-accent)] text-[var(--color-on-accent)] bg-[var(--color-accent-soft)] text-[14px] font-medium flex items-center justify-center gap-2"
            >
              <Plus size={16} /> Aufgabe hinzufügen
            </button>

            {plans.length > 0 && (
              <button
                onClick={() => setPlanPickerOpen(true)}
                className="w-full mt-2 py-3 text-[14px] font-medium text-[var(--color-on-accent)]"
              >
                Routine hinzufügen
              </button>
            )}
          </>
        )}
      </div>

      {view === 'today' && ordered.length > 0 && (
        <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <div className="rounded-3xl bg-[var(--color-surface)] shadow-[var(--shadow-card)] px-4 py-3 flex flex-col">
            <div className="flex items-center justify-between text-[13px] text-[var(--color-text-muted)] px-1">
              <span>
                Zusammen <b className="text-[var(--color-text)]">{formatDurationLong(total)}</b>
              </span>
              <button
                className="underline decoration-dotted"
                onClick={() => {
                  setTargetInput(session?.targetTime ? new Date(session.targetTime).toTimeString().slice(0, 5) : '');
                  setTargetOpen(true);
                }}
              >
                {session?.targetTime ? `Ziel ${formatClock(new Date(session.targetTime))}` : 'Zielzeit festlegen'}
              </button>
            </div>
            {targetDelta && (
              <span className={`text-[12px] mt-1 px-1 ${targetDelta.isOverTarget ? 'text-[#8A4B3E]' : 'text-[var(--color-text-muted)]'}`}>
                {targetDelta.isOverTarget
                  ? `${Math.round(Math.abs(targetDelta.deltaSeconds) / 60)} Min. über deinem Zeitrahmen`
                  : `${Math.round(Math.abs(targetDelta.deltaSeconds) / 60)} Min. Puffer`}
              </span>
            )}
            <button
              onClick={() => {
                unlockAudio();
                void startSession();
              }}
              className="w-full mt-3 pl-2 pr-5 py-2 rounded-full text-[15px] font-semibold bg-[var(--color-accent)] text-[var(--color-on-accent)] flex items-center gap-3 active:scale-[0.98] transition-transform"
            >
              <span className="h-10 w-10 shrink-0 rounded-full bg-white/85 flex items-center justify-center">
                <Play size={16} fill="currentColor" strokeWidth={0} className="ml-[3px]" />
              </span>
              <span className="flex-1 text-left">Los geht's</span>
              <span className="text-[13px] font-medium opacity-80">fertig gegen {formatClock(schedule.finishAt)}</span>
            </button>
          </div>
        </div>
      )}

      <TaskEditorSheet
        open={addOpen}
        mode="create"
        usedColors={usedColors}
        onClose={() => setAddOpen(false)}
        onSave={(value) => void addTask(value)}
      />

      {editingTask && (
        <TaskEditorSheet
          open={Boolean(editingTask)}
          mode="edit"
          usedColors={usedColors}
          initial={editingTask as TaskEditorValue}
          onClose={() => setEditId(null)}
          onSave={(value) => void updateTask(editingTask.id, value)}
          onDelete={() => {
            void removeTask(editingTask.id);
            setEditId(null);
          }}
        />
      )}

      <BottomSheet open={planPickerOpen} onClose={() => setPlanPickerOpen(false)} title="Routine hinzufügen">
        <div className="flex flex-col gap-2 pb-2">
          {plans.map((plan) => {
            const list = templates[plan.id] ?? [];
            const Icon = getIconComponent(plan.icon ?? 'ListTodo');
            const duration = sumDurations(list);
            return (
              <button
                key={plan.id}
                onClick={() => {
                  void addTemplatesToDraft(plan.id, list);
                  setPlanPickerOpen(false);
                }}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface-raised)] text-left"
              >
                <span className="h-11 w-11 rounded-2xl flex items-center justify-center bg-[var(--color-accent-soft)]">
                  <Icon size={20} color="var(--color-accent)" />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-medium text-[var(--color-text)]">{plan.name}</span>
                  <span className="block text-[13px] text-[var(--color-text-muted)]">
                    {list.length} Aufgaben · {formatDurationLong(duration)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      <BottomSheet open={targetOpen} onClose={() => setTargetOpen(false)} title="Zielzeit">
        <div className="flex flex-col gap-4 pb-2">
          <input
            type="time"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            className="h-14 px-4 rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[20px] text-center text-[var(--color-text)] outline-none focus:border-[var(--color-accent)]"
          />
          <div className="flex gap-3">
            {session?.targetTime && (
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  void setTargetTime(null);
                  setTargetOpen(false);
                }}
              >
                Entfernen
              </Button>
            )}
            <Button
              className="flex-1"
              onClick={() => {
                if (!targetInput) {
                  setTargetOpen(false);
                  return;
                }
                const [h, m] = targetInput.split(':').map(Number);
                const date = new Date();
                date.setHours(h, m, 0, 0);
                if (date.getTime() < Date.now()) date.setDate(date.getDate() + 1);
                void setTargetTime(date);
                setTargetOpen(false);
              }}
            >
              Übernehmen
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
