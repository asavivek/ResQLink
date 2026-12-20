import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { EmergencyTimeline } from '../../components/emergency/EmergencyTimeline';
import { EmergencyMap } from '../../components/maps/EmergencyMap';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/common/Loader';
import { PriorityTag } from '../../components/common/PriorityTag';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useEmergency } from '../../hooks/useEmergency';
import { useTranslation } from '../../hooks/useTranslation';
import {
  CATEGORY_MAP,
  LANGUAGES,
  REQUIRED_ASSISTANCE_OPTIONS,
} from '../../utils/constants';
import {
  formatDateTime,
  formatPhoneDisplay,
  formatTimeShort,
} from '../../utils/formatters';

const ASSISTANCE_LABEL_MAP = Object.fromEntries(
  REQUIRED_ASSISTANCE_OPTIONS.map((item) => [item.code, item.label])
);
const LANGUAGE_LABEL_MAP = Object.fromEntries(
  LANGUAGES.map((item) => [item.value, item.label])
);

export function TrackEmergency() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isMockMode } = useAuth();
  const { t } = useTranslation();
  const [lookupId, setLookupId] = useState('');

  const justCreated = Boolean(location.state?.justCreated);
  const { data, timeline, error, loading, lastCheckedAt, refetch } = useEmergency({
    emergencyId: id || null,
    pollIntervalMs: 12000,
  });

  const handleLookupSubmit = (event) => {
    event.preventDefault();
    const cleaned = lookupId.trim();
    if (!cleaned) return;
    navigate(`/citizen/track/${encodeURIComponent(cleaned)}`);
  };

  if (!id) {
    const requests = Array.isArray(data) ? data : [];
    return (
      <CitizenLayout
        breadcrumbs={[
          { label: 'Citizen portal', to: '/citizen/dashboard' },
          { label: 'Track request' },
        ]}
      >
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h1 className="text-28 font-bold text-ink-900">{t('track.title')}</h1>
              <p className="mt-1 text-16 text-text-secondary">
                {t('track.subtitle')}
              </p>
            </div>
            {isMockMode && (
              <span className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 font-mono text-14 text-text-secondary">
                Sample data (mock mode)
              </span>
            )}
          </div>

          <form
            onSubmit={handleLookupSubmit}
            className="flex flex-col gap-3 rounded border border-border bg-surface p-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Input
                id="track-lookup-id"
                label={t('track.refIdLabel')}
                hint="Example: RSQ1042"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                inputClassName="font-mono"
              />
            </div>
            <Button type="submit" variant="navy">
              {t('track.openBtn')}
            </Button>
          </form>

          <section aria-label="Your submitted requests" className="rounded border border-border bg-surface p-5">
            <h2 className="font-mono text-14 font-semibold uppercase tracking-wide text-ink-900">
              {t('track.submittedList')}
            </h2>
            {loading && requests.length === 0 ? (
              <div className="mt-3">
                <Loader label="Loading your requests..." />
              </div>
            ) : error ? (
              <p role="alert" className="mt-2 text-16 text-signal-critical-text">
                {error?.message || 'Could not load your emergency requests. Please try again.'}
              </p>
            ) : requests.length > 0 ? (
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {requests.map((req) => (
                  <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <span className="font-mono text-16 font-semibold text-ink-900 tabular-nums">
                        {req.id}
                      </span>
                      <span className="ml-3 text-14 text-text-secondary">
                        {CATEGORY_MAP[req.category]?.label || req.category} | {req.locality}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={req.status} compact />
                      <Link
                        to={`/citizen/track/${req.id}`}
                        className="inline-flex min-h-[36px] items-center rounded border border-border-input bg-surface px-3 py-1 text-14 font-medium text-ink-900 hover:bg-paper-200"
                      >
                        Track
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-16 text-text-secondary">
                No requests found for your account.
              </p>
            )}
          </section>
        </div>
      </CitizenLayout>
    );
  }

  const categoryLabel = data ? CATEGORY_MAP[data.category]?.label || data.category : '';

  return (
    <CitizenLayout
      breadcrumbs={[
        { label: 'Citizen portal', to: '/citizen/dashboard' },
        { label: 'Track request', to: '/citizen/track' },
        { label: id },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {loading && !data && !error ? (
          <Loader label="Loading emergency tracking details..." />
        ) : error ? (
          <div className="rounded border border-border bg-surface p-6">
            <h1 className="text-28 font-bold text-ink-900">{t('track.notFoundTitle')}</h1>
            <p className="mt-2 text-16 text-text-secondary">
              {t('track.notFoundDesc')}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/citizen/dashboard"
                className="inline-flex min-h-[44px] items-center rounded bg-ink-900 px-4 py-2 text-16 font-medium text-white hover:bg-ink-700"
              >
                {t('track.returnDash')}
              </Link>
              <Link
                to="/citizen/track"
                className="inline-flex min-h-[44px] items-center rounded border border-border-input bg-surface px-4 py-2 text-16 font-medium text-ink-900 hover:bg-paper-200"
              >
                Look up another ID
              </Link>
            </div>
          </div>
        ) : data ? (
          <>
            {justCreated && (
              <div
                role="status"
                className="rounded border border-border border-l-4 border-l-signal-normal bg-signal-normal-bg p-4 text-16 text-text-primary"
              >
                Emergency request <span className="font-mono font-semibold">{data.id}</span> has been submitted. Save this reference ID for tracking.
              </div>
            )}

            {/* Header summary bar */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-mono text-28 font-bold text-ink-900 tabular-nums">
                    {data.id}
                  </h1>
                  <PriorityTag priority={data.priority} />
                  <StatusBadge status={data.status} />
                  {isMockMode && (
                    <span className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 font-mono text-14 text-text-secondary">
                      Sample data (mock mode)
                    </span>
                  )}
                </div>
                <p className="text-16 text-text-secondary">
                  {categoryLabel} | Reported{' '}
                  <span className="font-mono text-text-primary tabular-nums">
                    {formatDateTime(data.createdAt)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-left sm:text-right">
                  <p className="font-mono text-14 text-text-secondary tabular-nums">
                    Last checked: {lastCheckedAt ? formatTimeShort(lastCheckedAt) : '--:--'}
                  </p>
                  <p className="text-14 text-text-muted">
                    Auto-refresh: 12s (paused when hidden)
                  </p>
                </div>
                <Button variant="secondary" size="sm" loading={loading} onClick={refetch}>
                  {t('track.refreshNow')}
                </Button>
              </div>
            </div>

            {/* Asymmetric 7/5 tracking layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left 7 cols: Timeline, Incident details, Optional AI summary */}
              <div className="space-y-6 lg:col-span-7">
                <section className="rounded border border-border bg-surface p-5">
                  <h2 className="mb-4 border-b border-border pb-2 font-mono text-18 font-semibold text-ink-900">
                    {t('track.sec01')}
                  </h2>
                  <EmergencyTimeline currentStatus={data.status} timeline={timeline} />
                </section>

                <section className="rounded border border-border bg-surface p-5">
                  <h2 className="border-b border-border pb-2 font-mono text-18 font-semibold text-ink-900">
                    {t('track.sec02')}
                  </h2>
                  <dl className="mt-3 divide-y divide-border text-16">
                    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                      <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                        Category
                      </dt>
                      <dd className="text-ink-900 sm:col-span-8">{categoryLabel}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                      <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                        People affected
                      </dt>
                      <dd className="font-mono font-semibold text-ink-900 tabular-nums sm:col-span-8">
                        {data.affectedCount}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                      <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                        Preferred language
                      </dt>
                      <dd className="text-ink-900 sm:col-span-8">
                        {LANGUAGE_LABEL_MAP[data.preferredLanguage] || data.preferredLanguage || 'English'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                      <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                        Description
                      </dt>
                      <dd className="text-text-primary sm:col-span-8">{data.description}</dd>
                    </div>
                    {Array.isArray(data.requiredAssistance) && data.requiredAssistance.length > 0 && (
                      <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                        <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                          Assistance needed
                        </dt>
                        <dd className="text-ink-900 sm:col-span-8">
                          {data.requiredAssistance
                            .map((code) => ASSISTANCE_LABEL_MAP[code] || code)
                            .join(', ')}
                        </dd>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12">
                      <dt className="text-14 font-medium text-text-secondary sm:col-span-4">
                        Location
                      </dt>
                      <dd className="text-text-primary sm:col-span-8">
                        {data.locality}
                        {data.address ? `, ${data.address}` : ''}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* AI-extracted information panel (strictly hidden when absent) */}
                {data.aiSummary && (
                  <section
                    aria-label="Automated intake summary"
                    className="rounded border border-border border-l-4 border-l-ink-900 bg-surface p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                      <h2 className="font-mono text-14 font-semibold uppercase tracking-wide text-ink-900">
                        {data.aiSummary.modelLabel || 'Automated intake summary'}
                      </h2>
                      <span className="font-mono text-14 text-text-secondary">
                        Backend supplied
                      </span>
                    </div>
                    {Array.isArray(data.aiSummary.extractedNeeds) &&
                      data.aiSummary.extractedNeeds.length > 0 && (
                        <div className="mt-3">
                          <h3 className="text-14 font-semibold text-ink-900">
                            Extracted needs
                          </h3>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-14 text-text-primary">
                            {data.aiSummary.extractedNeeds.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    {Array.isArray(data.aiSummary.detectedRiskFactors) &&
                      data.aiSummary.detectedRiskFactors.length > 0 && (
                        <div className="mt-3">
                          <h3 className="text-14 font-semibold text-ink-900">
                            Noted risk factors
                          </h3>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-14 text-text-primary">
                            {data.aiSummary.detectedRiskFactors.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    {data.aiSummary.confidenceNote && (
                      <p className="mt-3 border-t border-border pt-2 text-14 text-text-secondary">
                        {data.aiSummary.confidenceNote}
                      </p>
                    )}
                  </section>
                )}
              </div>

              {/* Right 5 cols: Map, Assigned Volunteer, Coordinator Contact */}
              <div className="space-y-6 lg:col-span-5">
                <EmergencyMap
                  coordinates={
                    data.coordinates ||
                    (typeof data.latitude === 'number' && typeof data.longitude === 'number'
                      ? { lat: data.latitude, lng: data.longitude }
                      : null)
                  }
                  locality={data.locality}
                  address={data.address}
                  category={data.category}
                  priority={data.priority}
                />

                <section className="rounded border border-border bg-surface p-5">
                  <h2 className="border-b border-border pb-2 font-mono text-14 font-semibold uppercase tracking-wide text-ink-900">
                    {t('track.assignedResponder')}
                  </h2>
                  {data.assignedVolunteer ? (
                    <dl className="mt-3 space-y-2 text-16">
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-secondary">First name</dt>
                        <dd className="font-semibold text-ink-900">
                          {data.assignedVolunteer.firstName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-secondary">Contact</dt>
                        <dd className="font-mono font-semibold text-ink-900 tabular-nums">
                          {formatPhoneDisplay(data.assignedVolunteer.phone)}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-14 text-text-secondary">
                      Pending assignment. Volunteer contact details appear here once an assigned responder accepts the task.
                    </p>
                  )}
                </section>

                <section className="rounded border border-border bg-surface p-5">
                  <h2 className="border-b border-border pb-2 font-mono text-14 font-semibold uppercase tracking-wide text-ink-900">
                    {t('track.coordinatorDesk')}
                  </h2>
                  {data.coordinatorContact ? (
                    <dl className="mt-3 space-y-2 text-14">
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-secondary">Assigned desk</dt>
                        <dd className="font-semibold text-ink-900">
                          {data.coordinatorContact.deskName}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-text-secondary">Desk phone</dt>
                        <dd className="font-mono font-semibold text-ink-900 tabular-nums">
                          {data.coordinatorContact.phone}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-14 text-text-secondary">
                      A duty coordinator reviews queued requests in order of urgency. For life-threatening emergencies, call 112 first.
                    </p>
                  )}
                </section>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </CitizenLayout>
  );
}
