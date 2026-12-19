import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, Users } from 'lucide-react';
import { CoordinatorLayout } from '../../components/layout/CoordinatorLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { PriorityTag } from '../../components/common/PriorityTag';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { dispatchService } from '../../services/dispatchService';
import { CATEGORY_MAP, EMERGENCY_STATUSES, PRIORITY_LEVELS } from '../../utils/constants';
import { can, getAllowedNextStatuses } from '../../utils/permissions';
import { ResponseTrendChart } from './components/charts/ResponseTrendChart';
import { VolunteerStatusChart } from './components/charts/VolunteerStatusChart';
import { CriticalAlertsPanel } from './components/CriticalAlertsPanel';
import { RecentActivityFeed } from './components/RecentActivityFeed';

export function CoordinatorDashboard() {
  const { user, isMockMode } = useAuth();
  const [queue, setQueue] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const canReadQueue = can(user, 'emergency:read_all');
  const canReadVolunteers = can(user, 'volunteer:read_available');
  const canManageAssignment = can(user, 'assignment:manage');
  const canSetPriority = can(user, 'emergency:set_priority');
  const canReview = can(user, 'emergency:review');
  const canEscalate = can(user, 'emergency:escalate');

  const loadAll = useCallback(async () => {
    if (!canReadQueue) return;
    setLoading(true);
    setError('');
    try {
      const [queueData, summaryData, alertsData, volunteersData] = await Promise.all([
        dispatchService.listQueue(user),
        dispatchService.getAnalyticsSummary(user),
        dispatchService.listAlerts(user),
        canReadVolunteers ? dispatchService.listVolunteers(user) : Promise.resolve([]),
      ]);
      setQueue(Array.isArray(queueData) ? queueData : []);
      setSummary(summaryData || null);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setVolunteers(Array.isArray(volunteersData) ? volunteersData : []);
    } catch (err) {
      setError(err?.message || 'Could not load coordination desk data.');
    } finally {
      setLoading(false);
    }
  }, [canReadQueue, canReadVolunteers, user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const availableVolunteers = useMemo(
    () => volunteers.filter((v) => v.status === 'AVAILABLE'),
    [volunteers]
  );

  const filteredQueue = useMemo(() => {
    return queue.filter((item) => {
      if (priorityFilter !== 'ALL' && item.priority !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${item.id} ${item.locality || ''} ${item.description || ''} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [queue, priorityFilter, statusFilter, search]);

  async function handleAssignVolunteer(emergencyId, volunteerId) {
    if (!volunteerId || !canManageAssignment) return;
    setBusyId(emergencyId);
    setFeedback('');
    setError('');
    try {
      await dispatchService.manageAssignment(user, emergencyId, volunteerId);
      setFeedback(`Assigned responder ${volunteerId} to ${emergencyId}.`);
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not assign volunteer.');
    } finally {
      setBusyId(null);
    }
  }

  async function handlePriorityChange(emergencyId, nextPriority) {
    if (!nextPriority || !canSetPriority) return;
    setBusyId(emergencyId);
    setFeedback('');
    setError('');
    try {
      await dispatchService.setPriority(user, emergencyId, nextPriority);
      setFeedback(`${emergencyId} priority updated to ${nextPriority}.`);
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not update priority.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusTransition(emergencyId, fromStatus, toStatus) {
    if (!toStatus || !canReview) return;
    setBusyId(emergencyId);
    setFeedback('');
    setError('');
    try {
      await dispatchService.reviewEmergency(user, emergencyId, fromStatus, toStatus);
      setFeedback(`${emergencyId} moved from ${fromStatus} to ${toStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not transition emergency status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleEscalateEmergency(emergencyId) {
    if (!canEscalate) return;
    setBusyId(emergencyId);
    setFeedback('');
    setError('');
    try {
      await dispatchService.escalate(user, emergencyId, 'Escalated from coordinator queue');
      setFeedback(`${emergencyId} escalated to Senior Command.`);
      await loadAll();
    } catch (err) {
      setError(err?.message || 'Could not escalate incident.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleAcknowledgeAlert(alertId) {
    setBusyId(alertId);
    try {
      await dispatchService.acknowledgeAlert(user, alertId);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function handleEscalateAlert(alertId) {
    setBusyId(alertId);
    try {
      await dispatchService.escalateAlert(user, alertId);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  function resetFilters() {
    setSearch('');
    setPriorityFilter('ALL');
    setStatusFilter('ALL');
  }

  const kpis = summary?.kpis || {};

  return (
    <CoordinatorLayout
      breadcrumbs={[
        { label: 'Coordination desk', to: '/coordinator/dashboard' },
        { label: 'Dispatch queue' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-28 font-bold text-ink-900">
                Coordinator Dispatch Console
              </h1>
              {isMockMode && (
                <span className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 font-mono text-14 text-text-secondary">
                  Sample data (mock mode)
                </span>
              )}
            </div>
            <p className="text-16 text-text-secondary">
              Signed in as{' '}
              <span className="font-medium text-text-primary">
                {user?.fullName || 'Coordinator'}
              </span>
              {' | '}
              {user?.locality || 'Chennai Operations'}
            </p>
          </div>

          <Button size="sm" variant="outline" loading={loading} onClick={loadAll}>
            Refresh queue
          </Button>
        </div>

        {/* Ruled KPI Summary Strip */}
        <dl
          aria-label="Operations summary metrics"
          className="grid grid-cols-2 divide-y divide-border rounded border border-border bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">Active needs</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {kpis.activeNeedsCount ?? 0}
            </dd>
            <p className="text-14 text-rescue-red-text">
              {kpis.criticalNeedsCount ?? 0} critical | {kpis.unassignedNeedsCount ?? 0} unassigned
            </p>
          </div>

          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Available volunteers
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-leaf-text tabular-nums">
              {kpis.availableVolunteersCount ?? 0}
            </dd>
            <p className="text-14 text-text-secondary">
              {kpis.activeVolunteersCount ?? 0} deployed of {kpis.totalVolunteersCount ?? 0}
            </p>
          </div>

          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">Open alerts</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-amber-text tabular-nums">
              {kpis.openAlertsCount ?? 0}
            </dd>
            <p className="text-14 text-text-secondary">Requires review or escalation</p>
          </div>

          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">Resolved today</dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {kpis.resolvedNeedsCount ?? 0}
            </dd>
            <p className="text-14 text-text-secondary">
              Avg response {kpis.avgResponseMinutes ?? 0} mins
            </p>
          </div>
        </dl>

        {error && <ErrorBanner title="Dispatch notice" message={error} />}

        {feedback && (
          <div
            role="status"
            className="rounded border border-leaf bg-leaf-tint px-4 py-3 text-14 font-semibold text-leaf-text"
          >
            {feedback}
          </div>
        )}

        {/* Charts Section */}
        {summary && (
          <section
            aria-label="Operational charts"
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <ResponseTrendChart data={summary.hourlyTrends || []} />
            </div>
            <div className="lg:col-span-5">
              <VolunteerStatusChart data={summary.volunteerStatusBreakdown || []} />
            </div>
          </section>
        )}

        {/* Emergency Dispatch Queue */}
        <section aria-labelledby="dispatch-queue-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <div>
              <h2
                id="dispatch-queue-heading"
                className="font-heading text-22 font-bold text-ink-900"
              >
                Emergency Needs Queue
              </h2>
              <p className="text-14 text-text-secondary">
                Filter intake requests, adjust priority, and dispatch available responders
              </p>
            </div>
            <span className="font-mono text-14 text-text-secondary">
              {filteredQueue.length} of {queue.length} requests | {availableVolunteers.length} standby
            </span>
          </div>

          {/* Filters */}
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
                placeholder="Search ID, locality, category, or notes..."
                aria-label="Search emergency queue"
                className="min-h-[44px] w-full rounded border border-border-input bg-white py-2 pl-9 pr-3 text-14 text-ink-900 placeholder:text-ink-500"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter queue by priority"
              className="min-h-[44px] rounded border border-border-input bg-white px-3 py-2 text-14 text-ink-900"
            >
              <option value="ALL">Priority: All</option>
              {PRIORITY_LEVELS.map((p) => (
                <option key={p.code} value={p.code}>
                  Priority: {p.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter queue by status"
              className="min-h-[44px] rounded border border-border-input bg-white px-3 py-2 text-14 text-ink-900"
            >
              <option value="ALL">Status: All</option>
              {EMERGENCY_STATUSES.map((s) => (
                <option key={s.code} value={s.code}>
                  Status: {s.label}
                </option>
              ))}
            </select>
          </div>

          {loading && queue.length === 0 ? (
            <Loader label="Loading emergency dispatch queue..." />
          ) : filteredQueue.length === 0 ? (
            <EmptyState
              variant="no-results"
              title="No matching emergency requests"
              description="Clear your search text or reset priority and status filters."
              action={
                <Button size="sm" variant="navy" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded border border-border bg-surface">
              <table className="w-full text-left text-14">
                <thead className="border-b border-border bg-paper-200 text-ink-900">
                  <tr>
                    <th className="px-4 py-3 font-mono font-semibold">Incident</th>
                    <th className="px-4 py-3 font-mono font-semibold">Location and People</th>
                    <th className="px-4 py-3 font-mono font-semibold">Priority</th>
                    <th className="px-4 py-3 font-mono font-semibold">Status</th>
                    <th className="px-4 py-3 font-mono font-semibold">Responder</th>
                    <th className="px-4 py-3 font-mono font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredQueue.map((item) => {
                    const catLabel = CATEGORY_MAP[item.category]?.label || item.category;
                    const nextStatuses = getAllowedNextStatuses(user, item.status);
                    const isBusy = busyId === item.id;

                    return (
                      <tr key={item.id} className="align-top hover:bg-paper">
                        <td className="max-w-xs px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-ink-900">{item.id}</span>
                            <span className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 text-14 text-text-secondary">
                              {catLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-14 text-text-primary">{item.description}</p>
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-ink-900">{item.locality}</p>
                          <p className="mt-1 inline-flex items-center gap-1 text-14 text-text-secondary">
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.affectedCount ?? 1} affected
                          </p>
                        </td>

                        <td className="px-4 py-3.5 space-y-2">
                          <PriorityTag priority={item.priority} />
                          {canSetPriority && item.status !== 'RESOLVED' && (
                            <select
                              aria-label={`Set priority for ${item.id}`}
                              disabled={isBusy}
                              value={item.priority}
                              onChange={(e) => handlePriorityChange(item.id, e.target.value)}
                              className="block rounded border border-border-input bg-white px-2 py-1 text-14 text-ink-900"
                            >
                              {PRIORITY_LEVELS.map((p) => (
                                <option key={p.code} value={p.code}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        <td className="px-4 py-3.5 space-y-2">
                          <StatusBadge status={item.status} compact />
                          {canReview && nextStatuses.length > 0 && (
                            <select
                              aria-label={`Update status for ${item.id}`}
                              disabled={isBusy}
                              value=""
                              onChange={(e) =>
                                handleStatusTransition(item.id, item.status, e.target.value)
                              }
                              className="block rounded border border-border-input bg-white px-2 py-1 text-14 text-ink-900"
                            >
                              <option value="">Advance status...</option>
                              {nextStatuses.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          {item.assignedVolunteer ? (
                            <div>
                              <p className="font-semibold text-ink-900">
                                {item.assignedVolunteer.name || item.assignedVolunteer.firstName}
                              </p>
                              <p className="font-mono text-14 text-text-secondary">
                                {item.assignedVolunteer.phone}
                              </p>
                            </div>
                          ) : (
                            <span className="font-semibold text-rescue-red-text">Unassigned</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          {item.status === 'RESOLVED' ? (
                            <span className="font-mono font-semibold text-leaf-text">Closed</span>
                          ) : (
                            <div className="flex flex-col items-end gap-2">
                              {canManageAssignment && (
                                <select
                                  aria-label={`Assign volunteer to ${item.id}`}
                                  disabled={isBusy || availableVolunteers.length === 0}
                                  value=""
                                  onChange={(e) => handleAssignVolunteer(item.id, e.target.value)}
                                  className="rounded border border-border-input bg-white px-2.5 py-1.5 text-14 text-ink-900 disabled:opacity-55"
                                >
                                  <option value="">
                                    {availableVolunteers.length === 0
                                      ? 'No standby responders'
                                      : 'Dispatch volunteer...'}
                                  </option>
                                  {availableVolunteers.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.name} ({v.zone})
                                    </option>
                                  ))}
                                </select>
                              )}

                              {canEscalate && item.status !== 'ESCALATED' && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  disabled={isBusy}
                                  onClick={() => handleEscalateEmergency(item.id)}
                                >
                                  <ArrowUpRight className="inline h-3.5 w-3.5 mr-1" aria-hidden="true" />
                                  Escalate
                                </Button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Bottom Operational Panels */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CriticalAlertsPanel
              alerts={alerts}
              onAcknowledge={handleAcknowledgeAlert}
              onEscalate={handleEscalateAlert}
              canEscalate={canEscalate}
              busyAlertId={busyId}
              compact
            />
          </div>
          <div className="lg:col-span-5">
            <RecentActivityFeed events={summary?.recentActivity || []} />
          </div>
        </section>
      </div>
    </CoordinatorLayout>
  );
}
