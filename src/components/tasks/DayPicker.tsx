import { dayLabel, fromKey, pickableDays, todayKey, weekdayShort } from '../../lib/days';

/** Tage zum Antippen: diese Woche und nächste Woche, plus „Noch offen“ — speichert ein echtes Datum. */
export function DayPicker({
  title,
  value,
  onChange,
  noneLabel = 'Noch offen',
  hint,
}: {
  title: string;
  value: string | null;
  onChange: (key: string | null) => void;
  noneLabel?: string;
  hint?: string;
}) {
  const { thisWeek, nextWeek } = pickableDays();
  const chip = (k: string) => {
    const active = value === k;
    const d = fromKey(k);
    const isToday = k === todayKey();
    return (
      <button
        key={k}
        type="button"
        onClick={() => onChange(active ? null : k)}
        className="flex flex-col items-center justify-center h-12 w-11 rounded-xl border text-[12px] leading-tight"
        style={{
          background: active ? 'var(--color-accent)' : 'var(--color-surface-raised)',
          color: active ? 'var(--color-on-accent)' : 'var(--color-text)',
          borderColor: active ? 'var(--color-accent)' : isToday ? 'var(--color-accent)' : 'var(--color-border)',
        }}
        aria-pressed={active}
        aria-label={dayLabel(k, true)}
      >
        <span className="font-semibold">{isToday ? 'Heute' : weekdayShort(k)}</span>
        <span className="text-[11px] opacity-75">{d.getDate()}.{d.getMonth() + 1}.</span>
      </button>
    );
  };
  return (
    <div>
      <h3 className="text-[13px] font-medium text-[var(--color-text-muted)] mb-1 text-center">{title}</h3>
      {hint && <p className="text-[11px] text-[var(--color-text-faint)] text-center mb-2">{hint}</p>}
      <div className="flex flex-col gap-2 items-center">
        <div className="flex flex-wrap justify-center gap-1.5">{thisWeek.map(chip)}</div>
        <span className="text-[11px] text-[var(--color-text-faint)]">nächste Woche</span>
        <div className="flex flex-wrap justify-center gap-1.5">{nextWeek.map(chip)}</div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="h-8 px-3 rounded-full text-[12px] font-medium border mt-1"
          style={{
            background: value === null ? 'var(--color-accent-soft)' : 'transparent',
            borderColor: value === null ? 'var(--color-accent)' : 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          {noneLabel}
        </button>
      </div>
    </div>
  );
}
