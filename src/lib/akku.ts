/**
 * Akku-Check: schätzt ein, ob das heutige Aufgabenpensum zur verfügbaren Zeit und zum Akku passt.
 * Grundidee aus Sandras Inhalten: Plane für dein müdes Ich, nicht für dein bestes — und rechne Puffer ein.
 */

export type AkkuLevel = 1 | 2 | 3 | 4 | 5;
export type AkkuStatus = 'empty' | 'luft' | 'passt' | 'knapp' | 'zuviel';

export const AKKU_LABELS: Record<AkkuLevel, string> = {
  1: 'fast leer',
  2: 'eher leer',
  3: 'halb voll',
  4: 'gut gefüllt',
  5: 'voll',
};

/** Anteil der freien Zeit, der bei diesem Akku realistisch für Aufgaben nutzbar ist (Rest = Puffer, Pausen, Unvorhergesehenes). */
const USABLE: Record<AkkuLevel, number> = { 1: 0.4, 2: 0.55, 3: 0.7, 4: 0.8, 5: 0.9 };

export interface AkkuTask {
  id: string;
  durationSeconds: number;
  movable: boolean;
}

export interface AkkuEvent {
  start: Date;
  end: Date;
  allDay: boolean;
}

export interface AkkuAssessment {
  status: AkkuStatus;
  /** Minuten von jetzt bis Feierabend */
  availableMin: number;
  /** davon durch Termine belegt */
  eventsMin: number;
  /** frei für Aufgaben (ohne Puffer) */
  freeMin: number;
  /** bei diesem Akku gut machbar */
  capacityMin: number;
  plannedMin: number;
  /** so viel müsste weg, damit es zum Akku passt */
  overMin: number;
  /** Aufgaben (von hinten), die man verschieben könnte */
  suggestMoveIds: string[];
  lowAkku: boolean;
}

export function parseEndTime(now: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const end = new Date(now);
  end.setHours(h || 0, m || 0, 0, 0);
  return end;
}

export function assessDay(level: AkkuLevel, now: Date, end: Date, tasks: AkkuTask[], events: AkkuEvent[]): AkkuAssessment {
  const availableMin = Math.max(0, Math.round((end.getTime() - now.getTime()) / 60000));
  let eventsMin = 0;
  for (const e of events) {
    if (e.allDay) continue;
    const s = Math.max(e.start.getTime(), now.getTime());
    const t = Math.min(e.end.getTime(), end.getTime());
    if (t > s) eventsMin += Math.round((t - s) / 60000);
  }
  const freeMin = Math.max(0, availableMin - eventsMin);
  const capacityMin = Math.round(freeMin * USABLE[level]);
  const plannedMin = Math.round(tasks.reduce((s, t) => s + t.durationSeconds, 0) / 60);
  const overMin = Math.max(0, plannedMin - capacityMin);

  let status: AkkuStatus;
  if (plannedMin === 0) status = 'empty';
  else if (plannedMin <= capacityMin * 0.75) status = 'luft';
  else if (plannedMin <= capacityMin) status = 'passt';
  else if (plannedMin <= freeMin) status = 'knapp';
  else status = 'zuviel';

  // Von hinten so viele verschiebbare Aufgaben vorschlagen, bis es zum Akku passt
  const suggestMoveIds: string[] = [];
  if (overMin > 0) {
    let rest = plannedMin;
    for (let i = tasks.length - 1; i >= 0 && rest > capacityMin; i--) {
      if (!tasks[i].movable) continue;
      suggestMoveIds.push(tasks[i].id);
      rest -= Math.round(tasks[i].durationSeconds / 60);
    }
  }

  return { status, availableMin, eventsMin, freeMin, capacityMin, plannedMin, overMin, suggestMoveIds, lowAkku: level <= 2 };
}

const fmt = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  if (h === 0) return `${m} Min.`;
  return m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`;
};

/** Bens Einschätzung in Sandras Ton (Du, ruhig, ohne Druck). */
export function benMessage(a: AkkuAssessment): { text: string; tip: string | null } {
  if (a.freeMin === 0) {
    return { text: 'Für heute ist eigentlich schon Feierabend. Alles, was jetzt noch ansteht, darf auf morgen.', tip: null };
  }
  let text: string;
  switch (a.status) {
    case 'empty':
      text = `Bei deinem Akku sind heute gut ${fmt(a.capacityMin)} Aufgaben drin.`;
      break;
    case 'luft':
      text = 'Das passt gut. Du hast heute sogar noch etwas Luft.';
      break;
    case 'passt':
      text = 'Das passt. Denk an kleine Pausen zwischendurch.';
      break;
    case 'knapp':
      text = `Das geht nur, wenn alles glatt läuft. Für deinen Akku sind etwa ${fmt(a.overMin)} zu viel geplant.`;
      break;
    case 'zuviel':
      text = `Das passt heute nicht in deine Zeit. Es sind etwa ${fmt(a.overMin)} mehr geplant, als dein Akku hergibt.`;
      break;
  }
  const tip = a.lowAkku
    ? 'Dein Akku ist niedrig. Mach heute einen leichten Tag: nur das Nötigste. Und wenn es geht, 15 Minuten raus ans Tageslicht.'
    : a.status === 'knapp' || a.status === 'zuviel'
      ? 'Was nicht dringend ist, darf in die Sammelliste. Das ist kein Scheitern, sondern Planung.'
      : a.status === 'empty'
        ? 'Der Rest ist Puffer für Pausen und Unvorhergesehenes.'
        : null;
  return { text, tip };
}

export { fmt as formatMinutes };

export interface SuggestCandidate {
  id: string;
  durationSeconds: number;
  priority?: 'A' | 'B' | 'C' | null;
  waiting?: boolean;
  completed: boolean;
  /** eingeplanter Tag (YYYY-MM-DD) oder null */
  planned: string | null;
  dueDate?: string | null;
}

/**
 * Bens Tagesvorschlag: wählt aus der Sammelliste, was heute noch in die freie Kraft passt.
 * Reihenfolge: liegen gebliebene / für heute eingeplante, Fristen heute/morgen, dann A, B, C, Rest.
 * Wartende Aufgaben und Aufgaben für einen späteren Tag bleiben außen vor.
 */
export function suggestForToday(items: SuggestCandidate[], minutesLeft: number, today: string, tomorrow: string): string[] {
  const rank = (t: SuggestCandidate) => {
    if (t.planned !== null && t.planned <= today) return 0;
    if (t.dueDate && t.dueDate <= today) return 0;
    if (t.dueDate === tomorrow) return 1;
    return ({ A: 2, B: 3, C: 4 } as Record<string, number>)[t.priority ?? ''] ?? 5;
  };
  const pool = items
    .filter((t) => !t.completed && !t.waiting && (t.planned === null || t.planned <= today))
    .map((t, i) => ({ t, i, r: rank(t) }))
    .sort((a, b) => a.r - b.r || a.i - b.i);
  const picked: string[] = [];
  let left = minutesLeft;
  for (const { t } of pool) {
    const m = Math.round(t.durationSeconds / 60);
    if (m <= left) {
      picked.push(t.id);
      left -= m;
    }
    if (picked.length >= 6 || left < 5) break;
  }
  return picked;
}
