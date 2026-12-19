import { Activity, AlertTriangle, CheckCircle2, FileText, Send } from 'lucide-react';

const EVENT_STYLES = {
  escalation: { icon: AlertTriangle, badge: 'bg-rescue-red-tint text-rescue-red-text' },
  match: { icon: Activity, badge: 'bg-sky-tint text-sky-text' },
  intake: { icon: FileText, badge: 'bg-sun-tint text-sun-text' },
  dispatch: { icon: Send, badge: 'bg-amber-tint text-amber-text' },
  resolved: { icon: CheckCircle2, badge: 'bg-leaf-tint text-leaf-text' },
};

export function RecentActivityFeed({ events = [] }) {
  return (
    <div className="rounded border border-border bg-surface p-5">
      <div className="mb-4 border-b border-border pb-3">
        <h3 className="font-heading text-18 font-bold text-ink-900">
          Recent Dispatch Activity
        </h3>
        <p className="text-14 text-text-secondary">
          Operational events across Chennai response zones
        </p>
      </div>

      {events.length === 0 ? (
        <p className="text-14 text-text-secondary">No recent activity logged yet.</p>
      ) : (
        <ol className="space-y-4">
          {events.map((event) => {
            const style = EVENT_STYLES[event.type] || EVENT_STYLES.dispatch;
            const Icon = style.icon;

            return (
              <li key={event.id} className="flex items-start gap-3">
                <div className={`mt-0.5 rounded-xs p-2 ${style.badge}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-14 font-medium text-ink-900">{event.message}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-14 text-text-secondary">
                    <span>{event.actor}</span>
                    <span>|</span>
                    <span>{event.zone}</span>
                    <span>|</span>
                    <span>{event.timestamp}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
