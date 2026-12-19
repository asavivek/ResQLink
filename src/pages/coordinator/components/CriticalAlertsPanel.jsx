import { AlertOctagon, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriorityTag } from '../../../components/common/PriorityTag';
import { Button } from '../../../components/common/Button';

export function CriticalAlertsPanel({
  alerts = [],
  onAcknowledge,
  onEscalate,
  canEscalate = false,
  busyAlertId = null,
  compact = false,
}) {
  const visibleAlerts = compact ? alerts.slice(0, 3) : alerts;

  return (
    <div className="rounded border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <AlertOctagon className="h-5 w-5 text-rescue-red" aria-hidden="true" />
          <div>
            <h3 className="font-heading text-18 font-bold text-ink-900">
              Critical Alerts and Escalations
            </h3>
            <p className="text-14 text-text-secondary">
              SLA watch items and unmatched high-priority emergencies
            </p>
          </div>
        </div>

        {compact && (
          <Link
            to="/coordinator/escalations"
            className="text-14 font-semibold text-sky-text underline hover:text-ink-900"
          >
            View all alerts
          </Link>
        )}
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="rounded border border-leaf bg-leaf-tint p-4 text-14 text-leaf-text">
          No alerts match the current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAlerts.map((alert) => {
            const isBusy = busyAlertId === alert.id;
            return (
              <div
                key={alert.id}
                className={`rounded border p-4 ${
                  alert.acknowledged
                    ? 'border-border bg-paper'
                    : 'border-rescue-red bg-rescue-red-tint'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityTag priority={alert.severity} />
                    <span className="font-mono text-14 font-semibold text-ink-900">
                      {alert.zone}
                    </span>
                    <span className="text-14 text-text-secondary">| {alert.createdAt}</span>
                  </div>

                  {alert.escalatedTo && (
                    <span className="inline-flex items-center gap-1 rounded-pill border border-rescue-red bg-white px-2.5 py-0.5 font-mono text-14 font-semibold text-rescue-red-text">
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      Escalated: {alert.escalatedTo}
                    </span>
                  )}
                </div>

                <h4 className="mt-2 font-heading text-18 font-bold text-ink-900">
                  {alert.title}
                </h4>
                <p className="mt-1 text-14 text-text-primary">{alert.message}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {!alert.acknowledged ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy || !canEscalate}
                      onClick={() => onAcknowledge?.(alert.id)}
                    >
                      Acknowledge
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-14 font-semibold text-leaf-text">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Acknowledged
                    </span>
                  )}

                  {!alert.escalatedTo && canEscalate && (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={isBusy}
                      onClick={() => onEscalate?.(alert.id)}
                    >
                      Escalate
                    </Button>
                  )}

                  {alert.relatedEmergencyId && (
                    <span className="ml-auto font-mono text-14 text-text-secondary">
                      Ref: {alert.relatedEmergencyId}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
