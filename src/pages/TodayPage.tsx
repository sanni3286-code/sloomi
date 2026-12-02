import { AkkuCheck } from '../components/akku/AkkuCheck';
import { publicUrl } from '../lib/publicUrl';

interface TodayPageProps {
  onPlanTasks: () => void;
}

export function TodayPage({ onPlanTasks }: TodayPageProps) {

  return (
    <div className="flex flex-col flex-1 pb-24">
      <div className="px-5 pt-6 safe-top flex flex-col items-center text-center gap-2">
        <img src={publicUrl('logo.png')} alt="Kopf trifft Welt" className="w-full max-w-[200px] mt-2" />
      </div>

      <div className="px-5 mt-5 flex-1">
        <AkkuCheck onPlanTasks={onPlanTasks} />
      </div>
    </div>
  );
}
