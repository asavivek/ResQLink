import { useTranslation } from '../../hooks/useTranslation';
import { EMERGENCY_STATUSES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function EmergencyTimeline({ currentStatus, timeline = [] }) {
  const { t } = useTranslation();
  const normalizedCurrent =
    String(currentStatus || '').trim().toUpperCase() === 'PENDING'
      ? 'SUBMITTED'
      : String(currentStatus || '').trim().toUpperCase();

  const historyByStatus = new Map();
  for (const entry of timeline) {
    const raw = String(entry?.status || '').trim().toUpperCase();
    const key = raw === 'PENDING' ? 'SUBMITTED' : raw;
    historyByStatus.set(key, entry);
  }

  const orderedBaseCodes = EMERGENCY_STATUSES.filter((s) => s.code !== 'ESCALATED').map(
    (s) => s.code
  );
  const currentBaseIndex = orderedBaseCodes.indexOf(normalizedCurrent);

  return (
    <ol aria-label="Emergency status timeline" className="relative space-y-0 border-l-2 border-border pl-5 ml-2">
      {EMERGENCY_STATUSES.map((statusDef) => {
        const recorded = historyByStatus.get(statusDef.code);
        const isEscalatedNode = statusDef.code === 'ESCALATED';
        const isCurrent = normalizedCurrent === statusDef.code;

        let state = 'UPCOMING';
        if (isCurrent) {
          state = 'CURRENT';
        } else if (recorded) {
          state = 'COMPLETED';
        } else if (!isEscalatedNode && currentBaseIndex !== -1) {
          const idx = orderedBaseCodes.indexOf(statusDef.code);
          if (idx !== -1 && idx < currentBaseIndex) {
            state = 'COMPLETED';
          }
        }

        let nodeStyle = 'border-2 border-border-input bg-surface';
        if (state === 'COMPLETED') {
          nodeStyle = 'border-2 border-signal-normal bg-signal-normal';
        } else if (state === 'CURRENT') {
          nodeStyle = isEscalatedNode
            ? 'border-2 border-signal-critical bg-signal-critical'
            : 'border-2 border-ink-900 bg-ink-900';
        }

        return (
          <li
            key={statusDef.code}
            aria-current={isCurrent ? 'step' : undefined}
            className="relative pb-5 last:pb-0"
          >
            {/* Square timeline node on the vertical rail */}
            <span
              aria-hidden="true"
              className={`absolute -left-[27px] top-1 block h-3 w-3 rounded-none ${nodeStyle}`}
            />

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={[
                    'font-mono text-14 font-semibold uppercase tracking-wide',
                    state === 'UPCOMING' ? 'text-text-muted' : 'text-ink-900',
                  ].join(' ')}
                >
                  {t(`status.${statusDef.code}`, statusDef.label)}
                </span>
                {isCurrent && (
                  <span
                    className={[
                      'rounded-xs border px-1.5 py-0.5 font-mono text-14 font-semibold uppercase',
                      isEscalatedNode
                        ? 'border-signal-critical bg-signal-critical-bg text-signal-critical-text'
                        : 'border-ink-900 bg-ink-100 text-ink-900',
                    ].join(' ')}
                  >
                    Current
                  </span>
                )}
              </div>

              <span className="font-mono text-14 text-text-secondary tabular-nums">
                {recorded?.timestamp
                  ? formatDateTime(recorded.timestamp)
                  : state === 'UPCOMING'
                    ? isEscalatedNode
                      ? 'Escalation standby'
                      : 'Upcoming'
                    : 'Recorded'}
              </span>
            </div>

            <p
              className={[
                'mt-1 text-14',
                state === 'UPCOMING' ? 'text-text-muted' : 'text-text-secondary',
              ].join(' ')}
            >
              {recorded?.note || statusDef.meaning}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
