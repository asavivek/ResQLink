import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, MapPin, Phone, Search } from 'lucide-react';
import { CoordinatorLayout } from '../../components/layout/CoordinatorLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { dispatchService } from '../../services/dispatchService';
import { can } from '../../utils/permissions';

const STATUS_OPTIONS = ['ALL', 'AVAILABLE', 'EN_ROUTE', 'ON_SITE', 'OFF_DUTY'];
const ZONE_OPTIONS = ['ALL', 'Adyar', 'Mylapore', 'Velachery', 'T. Nagar', 'Anna Nagar'];
const EDITABLE_STATUSES = ['AVAILABLE', 'EN_ROUTE', 'ON_SITE', 'OFF_DUTY'];

const VOLUNTEER_STATUS_STYLES = {
  AVAILABLE: 'border-leaf bg-leaf-tint text-leaf-text',
  EN_ROUTE: 'border-sky bg-sky-tint text-sky-text',
  ON_SITE: 'border-teal bg-teal-tint text-teal-text',
  OFF_DUTY: 'border-border bg-sand text-ink-700',
};

const VOLUNTEER_STATUS_LABELS = {
  AVAILABLE: 'Available',
  EN_ROUTE: 'En route',
  ON_SITE: 'On site',
  OFF_DUTY: 'Off duty',
};

export function CoordinatorVolunteers() {
  const { user } = useAuth();
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');

  const canReadVolunteers = can(user, 'volunteer:read_available');
  const canManageAssignment = can(user, 'assignment:manage');

  const loadVolunteers = useCallback(async () => {
    if (!canReadVolunteers) return;
    setLoading(true);
    setError('');
    try {
      const data = await dispatchService.listVolunteers(user, {
        search,
        status: statusFilter,
        zone: zoneFilter,
      });
      setVolunteers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Could not load volunteer roster.');
    } finally {
      setLoading(false);
    }
  }, [canReadVolunteers, search, statusFilter, zoneFilter, user]);

  useEffect(() => {
    loadVolunteers();
  }, [loadVolunteers]);

  const counts = useMemo(() => {
    return {
      total: volunteers.length,
      available: volunteers.filter((v) => v.status === 'AVAILABLE').length,
      deployed: volunteers.filter((v) => v.status === 'EN_ROUTE' || v.status === 'ON_SITE').length,
      offDuty: volunteers.filter((v) => v.status === 'OFF_DUTY').length,
    };
  }, [volunteers]);

  async function handleStatusChange(volunteerId, nextStatus) {
    if (!canManageAssignment) return;
    setBusyId(volunteerId);
    setError('');
    try {
      await dispatchService.updateVolunteerStatus(user, volunteerId, nextStatus);
      await loadVolunteers();
    } catch (err) {
      setError(err?.message || 'Could not update volunteer status.');
    } finally {
      setBusyId(null);
    }
  }

  function resetFilters() {
    setSearch('');
    setStatusFilter('ALL');
    setZoneFilter('ALL');
  }

  return (
    <CoordinatorLayout
      breadcrumbs={[
        { label: 'Coordination desk', to: '/coordinator/dashboard' },
        { label: 'Available volunteers' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">Volunteer Monitoring</h1>
          <p className="mt-1 text-16 text-text-secondary">
            Track responder skills, active missions, and readiness across Chennai corridors
          </p>
        </div>

        <dl className="grid grid-cols-2 divide-y divide-border rounded border border-border bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">Matching</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {counts.total}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-leaf-text">Available</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-leaf-text tabular-nums">
              {counts.available}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-sky-text">Deployed</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-sky-text tabular-nums">
              {counts.deployed}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">Off duty</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-700 tabular-nums">
              {counts.offDuty}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 gap-3 rounded border border-border bg-surface p-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, role, skill, or zone..."
              aria-label="Search volunteers"
              className="min-h-[44px] w-full rounded border border-border-input bg-white py-2 pl-9 pr-3 text-14 text-ink-900 placeholder:text-ink-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter volunteers by status"
            className="min-h-[44px] rounded border border-border-input bg-white px-3 py-2 text-14 text-ink-900"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                Status: {opt === 'ALL' ? 'All' : VOLUNTEER_STATUS_LABELS[opt] || opt}
              </option>
            ))}
          </select>

          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            aria-label="Filter volunteers by zone"
            className="min-h-[44px] rounded border border-border-input bg-white px-3 py-2 text-14 text-ink-900"
          >
            {ZONE_OPTIONS.map((z) => (
              <option key={z} value={z}>
                Zone: {z === 'ALL' ? 'All' : z}
              </option>
            ))}
          </select>
        </div>

        {error && <ErrorBanner title="Volunteer roster error" message={error} />}

        {loading && volunteers.length === 0 ? (
          <Loader label="Loading volunteers..." />
        ) : volunteers.length === 0 ? (
          <EmptyState
            variant="no-results"
            title="No volunteers match these filters"
            description="Broaden your skill search or reset status and zone filters."
            action={
              <Button size="sm" variant="navy" onClick={resetFilters}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {volunteers.map((vol) => {
              const badgeStyle =
                VOLUNTEER_STATUS_STYLES[vol.status] || VOLUNTEER_STATUS_STYLES.OFF_DUTY;
              const badgeLabel = VOLUNTEER_STATUS_LABELS[vol.status] || vol.status;

              return (
                <article
                  key={vol.id}
                  className="flex flex-col justify-between rounded border border-border bg-surface p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-14 text-text-secondary">{vol.id}</span>
                        <h2 className="font-heading text-18 font-bold text-ink-900">{vol.name}</h2>
                        <p className="text-14 text-text-secondary">{vol.role}</p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-pill border px-2.5 py-0.5 font-mono text-14 font-semibold ${badgeStyle}`}
                      >
                        {badgeLabel}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {vol.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 text-14 text-ink-900"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-14 text-text-secondary">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-ink-500" aria-hidden="true" />
                        <span>
                          {vol.zone} ({vol.distanceKm} km from hub)
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-ink-500" aria-hidden="true" />
                        <span className="font-mono">{vol.phone}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-ink-500" aria-hidden="true" />
                        <span>{vol.completedMissions} completed missions</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="font-mono text-14">
                      {vol.activeEmergencyId ? (
                        <span className="font-semibold text-sky-text">
                          Mission: {vol.activeEmergencyId}
                        </span>
                      ) : (
                        <span className="text-text-secondary">{vol.lastUpdated}</span>
                      )}
                    </div>

                    {canManageAssignment && (
                      <select
                        aria-label={`Change status for ${vol.name}`}
                        disabled={busyId === vol.id}
                        value={vol.status}
                        onChange={(e) => handleStatusChange(vol.id, e.target.value)}
                        className="rounded border border-border-input bg-white px-2.5 py-1 text-14 text-ink-900"
                      >
                        {EDITABLE_STATUSES.map((opt) => (
                          <option key={opt} value={opt}>
                            {VOLUNTEER_STATUS_LABELS[opt]}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </CoordinatorLayout>
  );
}
