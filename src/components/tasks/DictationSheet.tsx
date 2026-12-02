import { useEffect, useRef, useState } from 'react';
import { Mic, Square, X } from 'lucide-react';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { parseDictation, sortByPriority, type ParsedDay, type ParsedTask, type Priority } from '../../lib/dictation';
import { usePreferencesStore } from '../../store/preferencesStore';
import { useSessionStore } from '../../store/sessionStore';
import { useTodosStore } from '../../store/todosStore';
import { formatDurationLong } from '../../lib/format';
import { WEEKDAY_SHORT_LABELS } from '../../lib/weekday';
import { dayLabel, nextWeekdayKey, todayKey, tomorrowKey } from '../../lib/days';
import type { Weekday } from '../../types/models';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Wohin Aufgaben ohne Tagesangabe kommen */
  defaultDay: 'today' | null;
}

interface Row extends ParsedTask {
  key: number;
  minutes: number;
}

// Web Speech API (Chrome/Android: webkitSpeechRecognition, Safari ab iOS 14.5)
type SpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
function getRecognition(): SpeechRec | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

const DAY_OPTIONS: { value: string; label: string }[] = [
  { value: 'today', label: 'Heute' },
  { value: 'tomorrow', label: 'Morgen' },
  ...([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => ({ value: String(d), label: WEEKDAY_SHORT_LABELS[d] })),
  { value: 'none', label: 'Speicher' },
];
const dayToValue = (d: ParsedDay) => (d === null ? 'none' : String(d));
const valueToDay = (v: string): ParsedDay => (v === 'none' ? null : v === 'today' || v === 'tomorrow' ? v : (Number(v) as ParsedDay));
/** Gesprochener Tag → echtes Datum (Wochentage = nächstes Vorkommen) */
const dayToKey = (d: ParsedDay): string | null => (d === null ? null : d === 'today' ? todayKey() : d === 'tomorrow' ? tomorrowKey() : nextWeekdayKey(d as Weekday));

const EXAMPLE = 'Heute noch staubsaugen, 20 Minuten. Dann Wäsche aufhängen, 10 Minuten. Und die Steuer-Mail, wichtig und dringend, eine halbe Stunde.';

export function DictationSheet({ open, onClose, defaultDay }: Props) {
  const suggestFor = usePreferencesStore((s) => s.suggestFor);
  const addTask = useSessionStore((s) => s.addTask);
  const addTodo = useTodosStore((s) => s.addTodo);

  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const baseTextRef = useRef('');
  const speechSupported = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    if (!open) {
      recRef.current?.stop();
      setText('');
      setRows(null);
      setListening(false);
      setSpeechError(null);
    }
  }, [open]);

  const startListening = () => {
    const rec = getRecognition();
    if (!rec) return;
    setSpeechError(null);
    rec.lang = 'de-DE';
    rec.continuous = true;
    rec.interimResults = true;
    baseTextRef.current = text ? `${text.trim()} ` : '';
    rec.onresult = (e) => {
      let finalText = '';
      let interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      setText((baseTextRef.current + finalText + interim).replace(/\s+/g, ' '));
    };
    rec.onerror = (e) => {
      setSpeechError(e.error === 'not-allowed' ? 'Mikrofon ist nicht erlaubt. Du kannst auch tippen oder das Mikrofon der Tastatur nutzen.' : 'Die Spracherkennung hat gerade nicht geklappt. Versuch es nochmal oder tippe.');
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };
  const stopListening = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const understand = () => {
    stopListening();
    const parsed = parseDictation(text);
    setRows(
      parsed.map((t, i) => {
        const sugg = suggestFor(t.title, []);
        const seconds = t.durationSeconds ?? sugg.durationSeconds;
        return { ...t, day: t.day ?? defaultDay, key: i, minutes: Math.max(1, Math.round(seconds / 60)) };
      }),
    );
  };

  const update = (key: number, patch: Partial<Row>) => setRows((r) => r?.map((x) => (x.key === key ? { ...x, ...patch } : x)) ?? null);

  const commit = async () => {
    if (!rows?.length) return;
    const used: string[] = [];
    for (const r of sortByPriority(rows)) {
      const sugg = suggestFor(r.title, used);
      used.push(sugg.color);
      const base = { title: r.title, durationSeconds: r.minutes * 60, color: sugg.color, icon: sugg.icon };
      if (r.day === 'today') {
        await addTask({ ...base, priority: r.priority, sound: null });
      } else {
        await addTodo({ ...base, weekday: null, plannedDate: dayToKey(r.day), dueDate: dayToKey(r.due), priority: r.priority, waiting: r.waiting, waitingFor: r.waiting ? r.waitingFor : null });
      }
    }
    onClose();
  };

  const total = rows?.reduce((s, r) => s + r.minutes * 60, 0) ?? 0;
  const todayCount = rows?.filter((r) => r.day === 'today').length ?? 0;

  return (
    <BottomSheet open={open} onClose={onClose} title={rows ? 'Das habe ich verstanden' : 'Erzähl mir, was ansteht'}>
      {!rows ? (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-[var(--color-text-muted)]">
            Sprich oder tippe einfach drauflos: Aufgabe, wie lange sie dauert, wie wichtig sie ist und wann.
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder={EXAMPLE}
            className="w-full rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-3 text-[15px] text-[var(--color-text)] resize-none"
          />
          {speechSupported ? (
            <button
              onClick={listening ? stopListening : startListening}
              className="flex items-center justify-center gap-2 py-3 rounded-2xl text-[14px] font-medium"
              style={{ background: listening ? '#E9D6CF' : 'var(--color-accent-soft)', color: 'var(--color-on-accent)' }}
              aria-pressed={listening}
            >
              {listening ? <Square size={16} /> : <Mic size={16} />}
              {listening ? 'Ich höre zu … Tippen zum Beenden' : 'Diktieren'}
            </button>
          ) : (
            <p className="text-[12px] text-[var(--color-text-faint)]">Tipp: Mit dem Mikrofon deiner Handy-Tastatur kannst du auch hier diktieren.</p>
          )}
          {speechError && <p className="text-[12px] text-[#A35D4F]">{speechError}</p>}
          <Button size="lg" onClick={understand} disabled={!text.trim()}>
            Aufgaben erkennen
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.length === 0 ? (
            <p className="text-[14px] text-[var(--color-text-muted)]">Ich habe noch keine Aufgabe erkannt. Magst du es anders formulieren?</p>
          ) : (
            <p className="text-[13px] text-[var(--color-text-muted)]">
              {rows.length} {rows.length === 1 ? 'Aufgabe' : 'Aufgaben'}, zusammen {formatDurationLong(total)}
              {todayCount > 0 && todayCount < rows.length ? ` · ${todayCount} für heute` : ''}. Passt das so?
            </p>
          )}
          <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
            {rows.map((r) => (
              <div key={r.key} className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    value={r.title}
                    onChange={(e) => update(r.key, { title: e.target.value })}
                    className="flex-1 min-w-0 bg-transparent text-[15px] font-medium text-[var(--color-text)]"
                    aria-label="Aufgabe"
                  />
                  <button onClick={() => setRows((x) => x?.filter((y) => y.key !== r.key) ?? null)} aria-label="Entfernen" className="text-[var(--color-text-faint)]">
                    <X size={16} />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <label className="flex items-center gap-1 text-[var(--color-text-muted)]">
                    <input
                      type="number"
                      min={1}
                      max={480}
                      value={r.minutes}
                      onChange={(e) => update(r.key, { minutes: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-14 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-1 text-[var(--color-text)]"
                    />
                    Min.
                  </label>
                  <div className="flex gap-1" role="group" aria-label="Priorität">
                    {(['A', 'B', 'C'] as Priority[]).map((p) => (
                      <button
                        key={p}
                        onClick={() => update(r.key, { priority: r.priority === p ? null : p })}
                        className="h-7 w-7 rounded-full text-[12px] font-semibold border"
                        style={{
                          background: r.priority === p ? 'var(--color-accent)' : 'transparent',
                          color: r.priority === p ? 'var(--color-on-accent)' : 'var(--color-text-muted)',
                          borderColor: r.priority === p ? 'var(--color-accent)' : 'var(--color-border)',
                        }}
                        aria-pressed={r.priority === p}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <select
                    value={dayToValue(r.day)}
                    onChange={(e) => update(r.key, { day: valueToDay(e.target.value) })}
                    className="rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-1 text-[var(--color-text)]"
                    aria-label="Tag"
                  >
                    {DAY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {r.due !== null && <span className="text-[12px] px-1.5 rounded-md bg-[#F1D9D2] text-[#8A4B3E]">bis {dayLabel(dayToKey(r.due)!)}</span>}
                  <label className="flex items-center gap-1 text-[var(--color-text-muted)]">
                    <input type="checkbox" checked={r.waiting} onChange={(e) => update(r.key, { waiting: e.target.checked })} />
                    ⏳ wartet auf etwas
                  </label>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setRows(null)}>
              Zurück
            </Button>
            <Button className="flex-1" onClick={() => void commit()} disabled={!rows.length}>
              Übernehmen
            </Button>
          </div>
          <p className="text-[11px] text-[var(--color-text-faint)]">
            A = dringend und wichtig · B = wichtig, nicht dringend · C = dringend, nicht wichtig
          </p>
        </div>
      )}
    </BottomSheet>
  );
}
