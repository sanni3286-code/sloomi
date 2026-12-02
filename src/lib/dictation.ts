/**
 * Zerlegt diktierten oder getippten Freitext in einzelne Aufgaben — komplett lokal, ohne KI.
 * Erkennt: Dauer ("20 Minuten", "eine halbe Stunde"), Priorität (A/B/C, "wichtig und dringend"),
 * Tag ("heute", "morgen", "am Freitag") und "wartet auf …".
 *
 * Beispiel: "Heute muss ich noch staubsaugen, das dauert 20 Minuten, dann Wäsche aufhängen 10 Minuten
 * und die Steuer-Mail, das ist wichtig und dringend, eine halbe Stunde"
 */

export type Priority = 'A' | 'B' | 'C';
/** 'today' | 'tomorrow' | 0–6 (Mo–So) | null = kein Tag (Aufgabenspeicher) */
export type ParsedDay = 'today' | 'tomorrow' | 0 | 1 | 2 | 3 | 4 | 5 | 6 | null;

export interface ParsedTask {
  title: string;
  durationSeconds: number | null;
  priority: Priority | null;
  day: ParsedDay;
  /** Frist („bis Freitag“) */
  due: ParsedDay;
  waiting: boolean;
  waitingFor: string | null;
}

const NUM_WORDS: Record<string, number> = {
  ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10,
  elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19,
  zwanzig: 20, fünfundzwanzig: 25, dreißig: 30, dreissig: 30, fünfunddreißig: 35, vierzig: 40, fünfundvierzig: 45,
  fünfzig: 50, sechzig: 60, neunzig: 90,
};
const NUM = `(\\d+(?:[.,]\\d+)?|${Object.keys(NUM_WORDS).sort((a, b) => b.length - a.length).join('|')})`;
const toNum = (s: string) => (NUM_WORDS[s.toLowerCase()] ?? Number(s.replace(',', '.')));

const WEEKDAYS: [RegExp, ParsedDay][] = [
  [/montag/, 0], [/dienstag/, 1], [/mittwoch/, 2], [/donnerstag/, 3], [/freitag/, 4], [/samstag|sonnabend/, 5], [/sonntag/, 6],
];

interface Attr {
  start: number;
  end: number;
  apply: (t: ParsedTask) => void;
  /** Tag-Angaben gelten auch für die folgenden Aufgaben. */
  day?: ParsedDay;
}

type Matcher = { re: RegExp; make: (m: RegExpExecArray) => Omit<Attr, 'start' | 'end'> };

const dur = (sec: number) => ({ apply: (t: ParsedTask) => { t.durationSeconds = sec; } });
const prio = (p: Priority) => ({ apply: (t: ParsedTask) => { t.priority = p; } });
const day = (d: ParsedDay) => ({ day: d, apply: (t: ParsedTask) => { t.day = d; } });
const due = (d: ParsedDay) => ({ apply: (t: ParsedTask) => { t.due = d; } });
const DAY_WORD: [RegExp, () => ParsedDay][] = [
  [/übermorgen/, () => { const x = new Date(); x.setDate(x.getDate() + 2); return ((x.getDay() + 6) % 7) as ParsedDay; }],
  [/morgen/, () => 'tomorrow'], [/heute/, () => 'today'],
  ...WEEKDAYS.map(([re, d]): [RegExp, () => ParsedDay] => [re, () => d]),
];

// Reihenfolge wichtig: längere/spezifischere Muster zuerst.
const MATCHERS: Matcher[] = [
  // Dauer
  { re: /\b(eine\s+)?dreiviertel\s*stunde\b/g, make: () => dur(45 * 60) },
  { re: /\b(eine\s+)?viertel\s*stunde\b/g, make: () => dur(15 * 60) },
  { re: /\b(anderthalb|eineinhalb)\s*stunden?\b/g, make: () => dur(90 * 60) },
  { re: /\bzweieinhalb\s*stunden?\b/g, make: () => dur(150 * 60) },
  { re: /\b(eine\s+)?halbe\s*stunde\b/g, make: () => dur(30 * 60) },
  { re: new RegExp(`\\b${NUM}\\s*(?:bis|-|–|oder)\\s*${NUM}\\s*(minuten|minute|min|stunden|stunde|std|h)\\b`, 'g'), make: (m) => dur(toNum(m[2]) * (/^(st|h)/.test(m[3]) ? 3600 : 60)) },
  { re: new RegExp(`\\b${NUM}\\s*(minuten|minute|min|stunden|stunde|std|h)\\b`, 'g'), make: (m) => dur(Math.round(toNum(m[1]) * (/^(st|h)/.test(m[2]) ? 3600 : 60))) },
  { re: /\b(ganz\s+)?kurz\b/g, make: () => dur(5 * 60) },
  // Priorität
  { re: /\b(?:priorität|prio)\s*(a|b|c|be|bee|ce|zeh|eins|zwei|drei|hoch|mittel|niedrig)\b/g, make: (m) => prio(({ a: 'A', eins: 'A', hoch: 'A', b: 'B', be: 'B', bee: 'B', zwei: 'B', mittel: 'B', c: 'C', ce: 'C', zeh: 'C', drei: 'C', niedrig: 'C' } as Record<string, Priority>)[m[1]]) },
  { re: /\b(a|b|c)[-\s]?aufgabe\b/g, make: (m) => prio(m[1].toUpperCase() as Priority) },
  { re: /\b(?:wichtig|dringend),?\s*aber\s+nicht\s+(?:dringend|wichtig)\b/g, make: (m) => prio(m[0].startsWith('wichtig') ? 'B' : 'C') },
  { re: /\b(?:wichtig\s+und\s+dringend|dringend\s+und\s+wichtig|sehr\s+wichtig|super\s+wichtig)\b/g, make: () => prio('A') },
  { re: /\bnicht\s+(?:so\s+)?(?:dringend|eilig)\b/g, make: () => prio('B') },
  { re: /\bdringend\b|\beilig\b/g, make: () => prio('A') },
  { re: /\bwichtig\b/g, make: () => prio('B') },
  // Fristen: „bis Freitag“, „bis spätestens morgen“
  { re: /\bbis\s+(?:zum\s+|spätestens\s+|allerspätestens\s+)?(übermorgen|morgen|heute|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)\b/g, make: (m) => due((DAY_WORD.find(([re]) => re.test(m[1]))?.[1] ?? (() => null))()) },
  // Tage
  { re: /\bübermorgen\b/g, make: () => { const d = new Date(); d.setDate(d.getDate() + 2); return day(((d.getDay() + 6) % 7) as ParsedDay); } },
  { re: /\bmorgen\b/g, make: () => day('tomorrow') },
  { re: /\bheute\b/g, make: () => day('today') },
  ...WEEKDAYS.map(([re, d]): Matcher => ({ re: new RegExp(`\\b(?:am\\s+)?${re.source}\\b`, 'g'), make: () => day(d) })),
];

// Am Anfang/Ende eines Textstücks entfernte Füllwörter (nie mitten im Titel).
const FILLER = [
  'das kannst du mir bitte einplanen', 'kannst du mir das einplanen', 'bitte einplanen', 'einplanen',
  'heute muss ich noch', 'muss ich heute noch', 'dann müsste ich noch', 'müsste ich noch', 'müsste ich', 'muss ich noch', 'ich muss noch', 'muss ich', 'ich muss',
  'sollte ich noch', 'sollte ich', 'ich sollte', 'will ich noch', 'ich will', 'ich möchte', 'möchte ich', 'ich hab noch', 'ich habe noch',
  'und zwar', 'das dauert', 'dauert', 'braucht', 'ungefähr', 'etwa', 'circa', 'ca', 'so', 'für', 'das ist', 'ist', 'das', 'die', 'der', 'den',
  'und dann', 'und noch', 'außerdem', 'danach', 'dann', 'und', 'noch', 'auch', 'mal', 'einmal', 'bitte', 'erstmal', 'am', 'bis', 'mit', 'machen',
];
const FILLER_RE = new RegExp(`^(?:${FILLER.map((f) => f.replace(/\s+/g, '\\s+')).join('|')})\\b[\\s,]*`, 'i');
const FILLER_END_RE = new RegExp(`[\\s,]*\\b(?:${FILLER.filter((f) => f !== 'machen').map((f) => f.replace(/\s+/g, '\\s+')).join('|')})$`, 'i');

function cleanTitle(raw: string): string {
  let s = raw.replace(/[„“"]/g, '').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 12; i++) {
    const before = s;
    s = s.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, '');
    s = s.replace(FILLER_RE, '').replace(FILLER_END_RE, '');
    if (s === before) break;
  }
  if (!/[a-zäöüß]{2,}/i.test(s)) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Satzteile, die zwischen Aufgaben trennen. */
const SPLIT_RE = /\s*(?:[.;!?\n]+|\b(?:und\s+dann|und\s+danach|und\s+noch|außerdem|anschließend|danach|als\s+nächstes|zuletzt|dann)\b)\s*/gi;

export function parseDictation(input: string): ParsedTask[] {
  const text = input.replace(/\bprioritäten\s+sind\b.*$/i, '').trim();
  const tasks: ParsedTask[] = [];
  let carryDay: ParsedDay = null;

  for (const segment of text.split(SPLIT_RE)) {
    if (!segment.trim()) continue;
    const lower = segment.toLowerCase();

    // "wartet auf …" inkl. Rest bis Komma als Notiz
    const waits: Attr[] = [];
    const waitRe = /\b(?:wartet|warte|warten|warten\s+wir)\s+(?:noch\s+)?auf\s+([^,]*)/gi;
    let wm: RegExpExecArray | null;
    while ((wm = waitRe.exec(lower))) {
      const note = segment.slice(wm.index, wm.index + wm[0].length).replace(/^\S+\s+(?:noch\s+)?auf\s+/i, '').trim();
      waits.push({ start: wm.index, end: wm.index + wm[0].length, apply: (t) => { t.waiting = true; t.waitingFor = note || null; } });
    }

    // Attribute finden, Überschneidungen vermeiden (erstes Muster gewinnt)
    const attrs: Attr[] = [...waits];
    for (const { re, make } of MATCHERS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(lower))) {
        const start = m.index, end = m.index + m[0].length;
        if (attrs.some((a) => start < a.end && end > a.start)) continue;
        attrs.push({ start, end, ...make(m) });
      }
    }
    attrs.sort((a, b) => a.start - b.start);

    // Text und Attribute der Reihe nach durchgehen
    let current: ParsedTask | null = null;
    let currentHasAttr = false;
    let pending: Attr[] = [];
    let pos = 0;
    const startTask = (title: string) => {
      current = { title, durationSeconds: null, priority: null, day: carryDay, due: null, waiting: false, waitingFor: null };
      tasks.push(current);
      currentHasAttr = false;
      for (const p of pending) { p.apply(current); currentHasAttr = true; }
      pending = [];
    };
    const handleText = (chunk: string) => {
      // Kommas trennen Aufzählungen ("staubsaugen, Wäsche, Mails"), Attribute hängen am Vorgänger
      for (const piece of chunk.split(/,/)) {
        const title = cleanTitle(piece);
        if (!title) continue;
        if (current && !currentHasAttr && !/,/.test(chunk)) {
          current.title = cleanTitle(`${current.title} ${title}`);
        } else {
          startTask(title);
        }
      }
    };
    const list = [...attrs, null];
    list.forEach((a, i) => {
      if (pos < 0) return;
      const end = a ? a.start : segment.length;
      if (end > pos) handleText(segment.slice(pos, end));
      if (!a) { pos = -1; return; }
      if (a.day !== undefined) carryDay = a.day;
      // Tag-Angabe vor neuem Aufgabentext ("… und am Freitag Angebot prüfen") gehört zur nächsten Aufgabe
      const next = list[i + 1];
      const followingText = cleanTitle(segment.slice(a.end, next ? next.start : segment.length).split(',')[0]);
      const closesCurrent = /^\s*(?:,|und\b|\.)/i.test(segment.slice(a.end));
      const belongsToNext = a.day !== undefined && current !== null && currentHasAttr && followingText !== '' && !closesCurrent;
      if (current && !belongsToNext) { a.apply(current); currentHasAttr = true; } else pending.push(a);
      pos = a.end;
    });
    // Tag-Angabe ohne eigene Aufgabe (z. B. "heute:") gilt für die nächsten
  }

  return tasks;
}

const PRIO_ORDER: Record<string, number> = { A: 0, B: 1, C: 2 };
/** Sortiert stabil nach Priorität (A vor B vor C vor ohne). */
export function sortByPriority<T extends { priority: Priority | null }>(list: T[]): T[] {
  return list
    .map((t, i) => ({ t, i }))
    .sort((x, y) => (PRIO_ORDER[x.t.priority ?? ''] ?? 3) - (PRIO_ORDER[y.t.priority ?? ''] ?? 3) || x.i - y.i)
    .map((x) => x.t);
}
