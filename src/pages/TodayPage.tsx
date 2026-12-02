import { Plus } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import { TodayCalendarCard } from '../components/calendar/TodayCalendarCard';
import { AkkuCheck } from '../components/akku/AkkuCheck';
import { publicUrl } from '../lib/publicUrl';

interface TodayPageProps {
  onPlanTasks: () => void;
}

export function TodayPage({ onPlanTasks }: TodayPageProps) {
  const googleCalendarConnected = useSettingsStore((s) => s.settings.googleCalendarConnected);

  return (
    <div className="flex flex-col flex-1 pb-24">
      <div className="px-5 pt-6 safe-top flex flex-col items-center text-center gap-2">
        <img src={publicUrl('logo.png')} alt="Kopf trifft Welt" className="w-full max-w-[200px] mt-2" />
      </div>

      <div className="px-5 mt-5 flex-1">
        <AkkuCheck />
        {googleCalendarConnected && <TodayCalendarCard />}

        <button
          onClick={onPlanTasks}
          className="w-full py-3.5 rounded-2xl border border-dashed border-[var(--color-accent)] text-[var(--color-on-accent)] bg-[var(--color-accent-soft)] text-[14px] font-medium flex items-center justify-center gap-2"
        >
          <Plus size={16} /> Aufgaben planen
        </button>
      </div>
    </div>
  );
}
