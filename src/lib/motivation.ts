/**
 * Ruhige, neutrale Begleittexte für die laufende Aufgabe (Spec §54: Ben bewertet
 * nicht, es begleitet). Bewusst ohne jede Tempo- oder Leistungsaussage.
 */
const PHRASES = [
  'Du schaffst das.',
  'Ganz in Ruhe.',
  'Ein Schritt nach dem anderen.',
  'Alles der Reihe nach.',
  'Immer der Reihe nach.',
];

export function motivationFor(taskId: string): string {
  let hash = 0;
  for (let i = 0; i < taskId.length; i++) {
    hash = (hash * 31 + taskId.charCodeAt(i)) >>> 0;
  }
  return PHRASES[hash % PHRASES.length];
}

const ALMOST_PAUSE = ['Gleich ist Pause!', 'Noch kurz, dann Kaffee.', 'Pause in Sicht.'];
const ALMOST_DONE = ['Gleich geschafft!', 'Endspurt!', 'Fast fertig.'];

/** Kurzer Spruch von Ben in der letzten Minute einer Aufgabe. */
export function almostDoneFor(taskId: string, nextIsPause: boolean): string {
  let hash = 7;
  for (let i = 0; i < taskId.length; i++) {
    hash = (hash * 33 + taskId.charCodeAt(i)) >>> 0;
  }
  const list = nextIsPause ? ALMOST_PAUSE : ALMOST_DONE;
  return list[hash % list.length];
}

const PAUSE_SOON = ['In 5 Minuten ist Pause. Einmal durchatmen!', 'Noch 5 Minuten, dann Pause.', 'Bald Pause. Halte durch!'];

/** Bens Ankündigung 5 Minuten vor einer Pause. */
export function pauseSoonFor(taskId: string): string {
  let hash = 3;
  for (let i = 0; i < taskId.length; i++) {
    hash = (hash * 37 + taskId.charCodeAt(i)) >>> 0;
  }
  return PAUSE_SOON[hash % PAUSE_SOON.length];
}
