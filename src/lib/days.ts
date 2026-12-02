/** Tages-Helfer: Aufgaben werden mit echtem Datum (YYYY-MM-DD, lokale Zeit) eingeplant, ausgewählt wird aber bequem über Wochentage. */
import type { Weekday } from '../types/models';

const SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
export const todayKey = () => toKey(new Date());
export const tomorrowKey = () => toKey(addDays(new Date(), 1));

/** Montag der Woche (offset 0 = diese Woche) */
export function mondayOf(offset = 0): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}

/** „Heute“, „Morgen“ oder „Fr 4.12.“ */
export function dayLabel(key: string, long = false): string {
  if (key === todayKey()) return 'Heute';
  if (key === tomorrowKey()) return 'Morgen';
  const d = fromKey(key);
  return `${(long ? LONG : SHORT)[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`;
}
export const weekdayShort = (key: string) => SHORT[fromKey(key).getDay()];

/** Nächstes Vorkommen eines Wochentags (0 = Mo … 6 = So), heute eingeschlossen */
export function nextWeekdayKey(wd: Weekday): string {
  const now = new Date();
  const today = (now.getDay() + 6) % 7;
  return toKey(addDays(now, (wd - today + 7) % 7));
}

/** Eingeplanter Tag einer Aufgabe — alte Einträge mit nur Wochentag zählen zur aktuellen Woche */
export function plannedKeyOf(t: { plannedDate?: string | null; weekday: Weekday | null }): string | null {
  if (t.plannedDate) return t.plannedDate;
  if (t.weekday === null || t.weekday === undefined) return null;
  return toKey(addDays(mondayOf(0), t.weekday));
}

/** Auswahl-Tage: heute bis Ende nächster Woche */
export function pickableDays(): { thisWeek: string[]; nextWeek: string[] } {
  const thisWeek: string[] = [];
  const nextWeek: string[] = [];
  const mon = mondayOf(0);
  const t = todayKey();
  for (let i = 0; i < 14; i++) {
    const k = toKey(addDays(mon, i));
    if (k < t) continue;
    (i < 7 ? thisWeek : nextWeek).push(k);
  }
  return { thisWeek, nextWeek };
}
