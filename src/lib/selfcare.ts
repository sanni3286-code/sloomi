/** Kleine Selbstfürsorge-Bausteine, die Ben bei wenig Akku vorschlägt (passend zu den Kopf-trifft-Welt-Inhalten). */
export interface SelfCare {
  title: string;
  minutes: number;
  icon: string;
  why: string;
}

export const SELF_CARE: SelfCare[] = [
  { title: '3 Minuten durchatmen', minutes: 3, icon: 'HeartPulse', why: 'Ruhiger Atem sagt dem Körper: Es ist gerade keine Gefahr.' },
  { title: 'Ein Glas Wasser trinken', minutes: 2, icon: 'GlassWater', why: 'Im Tunnel vergessen wir das Trinken oft komplett.' },
  { title: 'Kurz dehnen', minutes: 5, icon: 'PersonStanding', why: 'Ein paar Bewegungen lösen, was sich beim Sitzen festsetzt.' },
  { title: '5 Minuten Stille', minutes: 5, icon: 'Brain', why: 'Keine Reize, keine Entscheidungen. Der Kopf darf kurz leer laufen.' },
  { title: '10 Minuten an die frische Luft', minutes: 10, icon: 'Footprints', why: 'Draußen ist es leiser, und Bewegung hilft beim Abschalten.' },
  { title: '15 Minuten Tageslicht', minutes: 15, icon: 'Sprout', why: 'Selbst ein grauer Tag draußen ist heller als jedes Büro.' },
];

/** Bei leerem Akku zuerst die kürzesten Bausteine, sonst gemischt */
export function selfCareFor(level: number, freeMinutes: number): SelfCare[] {
  const fits = SELF_CARE.filter((s) => s.minutes <= Math.max(3, freeMinutes));
  const sorted = level <= 1 ? [...fits].sort((a, b) => a.minutes - b.minutes) : fits;
  return sorted.slice(0, 4);
}

export const isSelfCareTitle = (title: string) => SELF_CARE.some((s) => s.title === title) || /pause|durchatmen|tageslicht|spazier/i.test(title);
