import { create } from 'zustand';
import { clearSavedToken, loadSavedToken, fetchTodaysEvents, fetchUpcomingEvents, fetchWeekEvents, requestAccessToken, type CalendarEvent } from '../lib/googleCalendar';
import { useSettingsStore } from './settingsStore';

interface CalendarState {
  accessToken: string | null;
  events: CalendarEvent[];
  upcomingEvents: CalendarEvent[];
  /** Termine der aktuellen Woche (Mo–So) */
  weekEvents: CalendarEvent[];
  /** angezeigte Woche relativ zu heute (0 = diese Woche) */
  weekOffset: number;
  setWeekOffset: (offset: number) => Promise<void>;
  loading: boolean;
  /** true, wenn zuvor verbunden, die stille Reauthentifizierung beim Laden aber fehlschlug. */
  needsReconnect: boolean;
  error: string | null;

  connect: () => Promise<void>;
  disconnect: () => void;
  trySilentReconnect: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  accessToken: null,
  events: [],
  upcomingEvents: [],
  weekEvents: [],
  weekOffset: 0,
  loading: false,
  needsReconnect: false,
  error: null,

  connect: async () => {
    set({ loading: true, error: null });
    try {
      const token = await requestAccessToken(false);
      set({ accessToken: token, needsReconnect: false });
      await useSettingsStore.getState().update({ googleCalendarConnected: true });
      await get().refresh();
    } catch {
      set({ loading: false, error: 'Verbindung mit Google Kalender fehlgeschlagen.' });
    }
  },

  disconnect: () => {
    clearSavedToken();
    set({ accessToken: null, events: [], upcomingEvents: [], weekEvents: [], needsReconnect: false, error: null });
    void useSettingsStore.getState().update({ googleCalendarConnected: false });
  },

  trySilentReconnect: async () => {
    const wasConnected = useSettingsStore.getState().settings.googleCalendarConnected;
    if (!wasConnected) return;
    const saved = loadSavedToken();
    if (saved) {
      set({ accessToken: saved, needsReconnect: false });
      await get().refresh();
      return;
    }
    set({ loading: true });
    try {
      const token = await requestAccessToken(true);
      set({ accessToken: token, needsReconnect: false });
      await get().refresh();
    } catch {
      set({ loading: false, needsReconnect: true });
    }
  },

  setWeekOffset: async (offset) => {
    set({ weekOffset: offset });
    const token = get().accessToken;
    if (!token) return;
    try {
      set({ weekEvents: await fetchWeekEvents(token, offset) });
    } catch {
      /* Woche bleibt leer */
    }
  },

  refresh: async () => {
    const token = get().accessToken;
    if (!token) return;
    set({ loading: true, error: null });
    try {
      const [events, upcomingEvents, weekEvents] = await Promise.all([
        fetchTodaysEvents(token),
        fetchUpcomingEvents(token),
        fetchWeekEvents(token, get().weekOffset).catch(() => [] as CalendarEvent[]),
      ]);
      set({ events, upcomingEvents, weekEvents, loading: false });
    } catch (err) {
      if (err instanceof Error && err.message === 'unauthorized') {
        set({ accessToken: null, loading: false, needsReconnect: true });
      } else {
        set({ loading: false, error: 'Termine konnten nicht geladen werden.' });
      }
    }
  },
}));
