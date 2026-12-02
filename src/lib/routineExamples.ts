/**
 * Beispiel-Routinen aus Blatt 3 „Was mich trägt“ (Planer-Set Kopf trifft Welt) — zum Übernehmen in die App.
 * Routinen sparen Entscheidungen. Und damit Kraft.
 */
export interface RoutineExample {
  name: string;
  icon: string;
  steps: { title: string; minutes: number; icon: string; color: string }[];
}

const SAGE = '#8CBD9D';
const BEIGE = '#C9A87C';
const ROSE = '#D49A8C';
const BLUE = '#8FB3C9';

export const ROUTINE_EXAMPLES: RoutineExample[] = [
  {
    name: 'Wochenstart',
    icon: 'ClipboardList',
    steps: [
      { title: 'Sammeln: alles raus aus dem Kopf', minutes: 5, icon: 'PenLine', color: BEIGE },
      { title: 'Sortieren: A, B oder C', minutes: 3, icon: 'ListTodo', color: ROSE },
      { title: 'Verteilen: erst Termine, dann A-Aufgaben', minutes: 4, icon: 'CalendarClock', color: SAGE },
      { title: 'Wartendes prüfen', minutes: 2, icon: 'Clock', color: BLUE },
      { title: 'Leichten Tag markieren', minutes: 1, icon: 'Sofa', color: SAGE },
    ],
  },
  {
    name: 'Guter Morgen',
    icon: 'Coffee',
    steps: [
      { title: 'Ein Glas Wasser', minutes: 1, icon: 'GlassWater', color: BLUE },
      { title: 'Kurz dehnen', minutes: 5, icon: 'PersonStanding', color: SAGE },
      { title: '5 Minuten Tageslicht', minutes: 5, icon: 'Sprout', color: SAGE },
    ],
  },
  {
    name: 'Pausen am Tag',
    icon: 'Timer',
    steps: [
      { title: 'Bildschirmpause', minutes: 5, icon: 'Laptop', color: BLUE },
      { title: 'Kurz raus an die Luft', minutes: 10, icon: 'Footprints', color: SAGE },
      { title: 'Feste Mittagspause', minutes: 30, icon: 'Utensils', color: BEIGE },
    ],
  },
  {
    name: 'Feierabend',
    icon: 'House',
    steps: [
      { title: 'Laptop zu, Liste für morgen', minutes: 5, icon: 'Laptop', color: BEIGE },
      { title: 'Tasche für morgen packen', minutes: 5, icon: 'Backpack', color: SAGE },
      { title: '5 Minuten aufräumen', minutes: 5, icon: 'Sparkles', color: BLUE },
    ],
  },
  {
    name: 'Ruhiger Abend',
    icon: 'Bed',
    steps: [
      { title: 'Kleidung für morgen rauslegen', minutes: 3, icon: 'Shirt', color: BEIGE },
      { title: 'Handy weg', minutes: 1, icon: 'Phone', color: ROSE },
      { title: '5 Minuten Stille', minutes: 5, icon: 'Brain', color: SAGE },
    ],
  },
  {
    name: 'Kurz durchatmen',
    icon: 'HeartPulse',
    steps: [
      { title: '3 Minuten durchatmen', minutes: 3, icon: 'HeartPulse', color: SAGE },
      { title: 'Ein Glas Wasser', minutes: 1, icon: 'GlassWater', color: BLUE },
      { title: 'Kurz bewegen', minutes: 5, icon: 'Footprints', color: BEIGE },
    ],
  },
];
