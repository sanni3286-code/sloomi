import { useState } from 'react';
import { Plus } from 'lucide-react';
import { usePlansStore } from '../store/plansStore';
import { sumDurations } from '../lib/scheduleEngine';
import { PlanCard } from '../components/plans/PlanCard';
import { PlanEditorPage } from './PlanEditorPage';
import { BottomSheet } from '../components/common/BottomSheet';
import { Button } from '../components/common/Button';
import { Ben } from '../components/ben/Ben';
import { ROUTINE_EXAMPLES, type RoutineExample } from '../lib/routineExamples';
import { getIconComponent } from '../lib/iconLibrary';

export function PlansPage() {
  const plans = usePlansStore((s) => s.plans);
  const templates = usePlansStore((s) => s.templates);
  const createPlan = usePlansStore((s) => s.createPlan);
  const deletePlan = usePlansStore((s) => s.deletePlan);
  const addTemplate = usePlansStore((s) => s.addTemplate);

  // Beispiel aus Blatt 3 als eigene Routine übernehmen (danach frei anpassbar)
  const adoptExample = async (ex: RoutineExample) => {
    const plan = await createPlan(ex.name, ex.icon);
    for (const step of ex.steps) {
      await addTemplate(plan.id, { title: step.title, durationSeconds: step.minutes * 60, color: step.color, icon: step.icon, sound: null });
    }
    setSelectedPlanId(plan.id);
  };
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  if (selectedPlanId) {
    return (
      <PlanEditorPage
        planId={selectedPlanId}
        onBack={() => setSelectedPlanId(null)}
        onStarted={() => setSelectedPlanId(null)}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 pb-24">
      <div className="px-5 pt-6 safe-top flex flex-col items-center text-center gap-2">
        <Ben pose="routine" size={170} className="mt-10" />
        <h1 className="text-[26px] font-semibold text-[var(--color-text)]">Meine Routinen</h1>
        <p className="text-[14px] text-[var(--color-text-muted)]">Routinen sparen Entscheidungen. Und damit Kraft.</p>
      </div>

      <div className="px-5 mt-5 flex-1 flex flex-col gap-2">
        {plans.map((plan) => {
          const list = templates[plan.id] ?? [];
          return (
            <PlanCard
              key={plan.id}
              name={plan.name}
              icon={plan.icon}
              taskCount={list.length}
              totalSeconds={sumDurations(list)}
              onTap={() => setSelectedPlanId(plan.id)}
              onDelete={() => setDeleteId(plan.id)}
            />
          );
        })}

        <button
          onClick={() => {
            setNameInput('');
            setCreateOpen(true);
          }}
          className="flex items-center justify-center gap-2 py-4 rounded-2xl border border-dashed border-[var(--color-accent)] text-[var(--color-on-accent)] bg-[var(--color-accent-soft)] text-[14px] font-medium mt-1"
        >
          <Plus size={16} /> Neue Routine
        </button>

        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-text-faint)] mt-6 px-1">Beispiele zum Übernehmen</h2>
        <p className="text-[13px] text-[var(--color-text-muted)] px-1 -mt-1">3 bis 5 Routinen reichen völlig. Klein anfangen.</p>
        <div className="grid grid-cols-2 gap-2">
          {ROUTINE_EXAMPLES.filter((ex) => !plans.some((p) => p.name === ex.name)).map((ex) => {
            const Icon = getIconComponent(ex.icon);
            const minutes = ex.steps.reduce((sum, st) => sum + st.minutes, 0);
            return (
              <button
                key={ex.name}
                onClick={() => void adoptExample(ex)}
                className="flex flex-col items-start gap-1.5 p-3 rounded-2xl bg-[var(--color-surface)] text-left border border-transparent active:border-[var(--color-accent)]"
              >
                <span className="h-8 w-8 rounded-xl flex items-center justify-center bg-[var(--color-accent-soft)]">
                  <Icon size={16} color="#5E8A6C" />
                </span>
                <span className="text-[14px] font-medium text-[var(--color-text)]">{ex.name}</span>
                <span className="text-[12px] text-[var(--color-text-muted)] leading-snug">{ex.steps.map((st) => st.title).join(' · ')}</span>
                <span className="text-[11px] text-[var(--color-text-faint)]">ca. {minutes} Min. · übernehmen +</span>
              </button>
            );
          })}
        </div>
      </div>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Neue Routine">
        <div className="flex flex-col gap-4 pb-2">
          <input
            autoFocus
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="z.B. Morgenroutine"
            className="h-14 px-4 rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] text-[17px] text-[var(--color-text)] outline-none focus:border-[var(--color-accent)]"
          />
          <Button
            size="lg"
            disabled={!nameInput.trim()}
            onClick={() => {
              void (async () => {
                const plan = await createPlan(nameInput.trim(), null);
                setCreateOpen(false);
                setSelectedPlanId(plan.id);
              })();
            }}
          >
            Plan erstellen
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title="Routine löschen?">
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-[14px] text-[var(--color-text-muted)]">
            {deleteId ? plans.find((p) => p.id === deleteId)?.name : ''} wird dauerhaft gelöscht.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleteId(null)}>
              Abbrechen
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                if (deleteId) void deletePlan(deleteId);
                setDeleteId(null);
              }}
            >
              Löschen
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
