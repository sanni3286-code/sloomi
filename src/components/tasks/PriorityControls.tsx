import { Hourglass } from 'lucide-react';

export type Priority = 'A' | 'B' | 'C';

/** Farben wie auf der Sammelliste (PDF): A Rosé, B Beige, C Salbei */
export const PRIORITY_INFO: Record<Priority, { label: string; short: string; bg: string; fg: string }> = {
  A: { label: 'dringend und wichtig', short: 'dringend', bg: '#F1D9D2', fg: '#8A4B3E' },
  B: { label: 'wichtig, nicht dringend', short: 'wichtig', bg: '#EFE4D2', fg: '#76603F' },
  C: { label: 'dringend, nicht wichtig', short: 'kurz erledigen', bg: '#D8E5DB', fg: '#3F5E4A' },
};

/** Kleines Etikett in Listen, z. B. „A · dringend“ */
export function PriorityBadge({ priority, compact = false }: { priority?: Priority | null; compact?: boolean }) {
  if (!priority) return null;
  const p = PRIORITY_INFO[priority];
  return (
    <span className="inline-flex shrink-0 items-center gap-1 px-1.5 py-[1px] rounded-md text-[11px] font-semibold whitespace-nowrap" style={{ background: p.bg, color: p.fg }} title={p.label}>
      {priority}
      {!compact && <span className="font-medium">· {p.short}</span>}
    </span>
  );
}

/** Etikett „⏳ wartet auf …“ */
export function WaitingBadge({ waiting, waitingFor }: { waiting?: boolean; waitingFor?: string | null }) {
  if (!waiting) return null;
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md text-[11px] bg-[#F1EEE8] text-[#6B675F] max-w-full">
      <Hourglass size={11} className="shrink-0" />
      <span className="truncate">{waitingFor ? `wartet auf ${waitingFor}` : 'wartet'}</span>
    </span>
  );
}

/** Auswahl A/B/C mit Erklärung — Tippen auf die gewählte hebt sie wieder auf */
export function PriorityPicker({ value, onChange }: { value: Priority | null; onChange: (p: Priority | null) => void }) {
  return (
    <div>
      <h3 className="text-[13px] font-medium text-[var(--color-text-muted)] mb-3 text-center">Priorität (optional)</h3>
      <div className="grid grid-cols-3 gap-2">
        {(['A', 'B', 'C'] as Priority[]).map((p) => {
          const info = PRIORITY_INFO[p];
          const active = value === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onChange(active ? null : p)}
              className="flex flex-col items-center gap-0.5 py-2.5 px-1 rounded-2xl border-2 transition-colors"
              style={{ background: active ? info.bg : 'var(--color-surface-raised)', borderColor: active ? info.fg : 'var(--color-border)', color: active ? info.fg : 'var(--color-text-muted)' }}
              aria-pressed={active}
            >
              <span className="text-[17px] font-bold">{p}</span>
              <span className="text-[11px] leading-tight text-center">{info.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** „Wartet auf etwas“: Schalter plus Feld „Worauf?“ */
export function WaitingField({
  waiting,
  waitingFor,
  onChange,
}: {
  waiting: boolean;
  waitingFor: string;
  onChange: (waiting: boolean, waitingFor: string) => void;
}) {
  return (
    <div className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-3">
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={waiting} onChange={(e) => onChange(e.target.checked, waitingFor)} className="mt-1 h-4 w-4 accent-[#8CBD9D]" />
        <span className="flex-1">
          <span className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-text)]">
            <Hourglass size={14} /> Ich warte noch auf etwas
          </span>
          <span className="block text-[12px] text-[var(--color-text-muted)] mt-0.5">
            z. B. eine Antwort, einen Termin oder einen Zwischenschritt. Die Aufgabe bleibt in der Sammelliste, bis es weitergehen kann.
          </span>
        </span>
      </label>
      {waiting && (
        <input
          value={waitingFor}
          onChange={(e) => onChange(true, e.target.value)}
          placeholder="Worauf? z. B. Rückmeldung vom Handwerker"
          className="w-full mt-3 h-10 px-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[14px] text-[var(--color-text)] outline-none focus:border-[var(--color-accent)]"
        />
      )}
    </div>
  );
}
