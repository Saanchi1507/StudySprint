import { CalendarClock, History, LayoutDashboard, MessageSquareText, Timer } from 'lucide-react';
import { AppView } from '../types';

interface MobileNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const MOBILE_TABS: { id: AppView; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'history', label: 'History', Icon: History },
  { id: 'timer', label: 'Timer', Icon: Timer },
  { id: 'exams', label: 'Exams', Icon: CalendarClock },
  { id: 'coach', label: 'Coach', Icon: MessageSquareText },
];

export function MobileNav({ activeView, onNavigate }: MobileNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="grid grid-cols-5 h-14">
        {MOBILE_TABS.map(({ id, label, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`flex flex-col items-center justify-center min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                isActive
                  ? 'text-blue-700 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
