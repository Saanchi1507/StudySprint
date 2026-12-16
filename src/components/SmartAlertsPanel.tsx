import { AlertTriangle, CheckCircle2, Clock, Info, Plus } from 'lucide-react';
import { AlertSeverity, SmartAlert } from '../types';

interface SmartAlertsPanelProps {
  alerts: SmartAlert[];
  onQuickLogSubject: (subject?: string) => void;
}

const SEVERITY_STYLE: Record<
  AlertSeverity,
  {
    container: string;
    labelColor: string;
    Icon: typeof AlertTriangle;
  }
> = {
  attention: {
    container: 'bg-rose-50/70 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/60',
    labelColor: 'text-rose-800 dark:text-rose-300',
    Icon: AlertTriangle,
  },
  warning: {
    container: 'bg-amber-50/70 dark:bg-amber-950/35 border-amber-200 dark:border-amber-900/60',
    labelColor: 'text-amber-800 dark:text-amber-300',
    Icon: Clock,
  },
  positive: {
    container: 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-900/60',
    labelColor: 'text-emerald-800 dark:text-emerald-300',
    Icon: CheckCircle2,
  },
  info: {
    container: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
    labelColor: 'text-slate-700 dark:text-slate-300',
    Icon: Info,
  },
};

export function SmartAlertsPanel({ alerts, onQuickLogSubject }: SmartAlertsPanelProps) {
  return (
    <section
      aria-label="Smart revision alerts"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Smart study alerts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live reminders calculated from your session dates, confidence ratings, and weekly target
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {alerts.map((alert) => {
          const style = SEVERITY_STYLE[alert.severity];
          const Icon = style.Icon;
          return (
            <div
              key={alert.id}
              className={`border rounded-lg p-4 flex flex-col justify-between gap-3 ${style.container}`}
            >
              <div>
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${style.labelColor}`}>
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{alert.label}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {alert.message}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {alert.detail}
                </p>
              </div>

              {alert.actionSubject && (
                <div>
                  <button
                    type="button"
                    onClick={() => onQuickLogSubject(alert.actionSubject)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log {alert.actionSubject}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
