import { useCallback, useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { CoordinatorLayout } from '../../components/layout/CoordinatorLayout';
import { Button } from '../../components/common/Button';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { dispatchService } from '../../services/dispatchService';
import { can } from '../../utils/permissions';
import { NeedsByCategoryChart } from './components/charts/NeedsByCategoryChart';

export function CoordinatorResources() {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [selectedIncidentByResource, setSelectedIncidentByResource] = useState({});
  const [busyId, setBusyId] = useState(null);

  const canAllocate = can(user, 'resource:allocate');
  const canReadQueue = can(user, 'emergency:read_all');

  const loadData = useCallback(async () => {
    if (!canAllocate) return;
    setLoading(true);
    setError('');
    try {
      const [resData, queueData, summaryData] = await Promise.all([
        dispatchService.listResources(user),
        canReadQueue ? dispatchService.listQueue(user) : Promise.resolve([]),
        canReadQueue ? dispatchService.getAnalyticsSummary(user) : Promise.resolve(null),
      ]);
      setResources(Array.isArray(resData) ? resData : []);
      setEmergencies(
        (Array.isArray(queueData) ? queueData : []).filter((item) => item.status !== 'RESOLVED')
      );
      setSummary(summaryData || null);
    } catch (err) {
      setError(err?.message || 'Could not load relief resources.');
    } finally {
      setLoading(false);
    }
  }, [canAllocate, canReadQueue, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAllocate(resource) {
    const emergencyId =
      selectedIncidentByResource[resource.id] || emergencies[0]?.id;
    if (!emergencyId || !canAllocate) return;
    setBusyId(resource.id);
    setFeedback('');
    setError('');
    try {
      await dispatchService.allocateResource(user, emergencyId, {
        resourceId: resource.id,
        quantity: 2,
      });
      setFeedback(`Allocated 2 ${resource.unit} of ${resource.name} to ${emergencyId}.`);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not allocate resource.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <CoordinatorLayout
      breadcrumbs={[
        { label: 'Coordination desk', to: '/coordinator/dashboard' },
        { label: 'Relief resources' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">
            Relief Resources and Sector Analytics
          </h1>
          <p className="mt-1 text-16 text-text-secondary">
            Monitor relief inventory, category demand, and sector readiness
          </p>
        </div>

        {error && <ErrorBanner title="Resource allocation notice" message={error} />}

        {feedback && (
          <div
            role="status"
            className="rounded border border-leaf bg-leaf-tint px-4 py-3 text-14 font-semibold text-leaf-text"
          >
            {feedback}
          </div>
        )}

        {summary && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <NeedsByCategoryChart data={summary.needsByCategory || []} />
            </div>

            <div className="rounded border border-border bg-surface p-5 lg:col-span-6">
              <div className="mb-4">
                <h2 className="font-heading text-18 font-bold text-ink-900">
                  Zone Readiness Summary
                </h2>
                <p className="text-14 text-text-secondary">
                  Active workload and standby volunteers by Chennai sector
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-14">
                  <thead className="border-b border-border text-ink-700">
                    <tr>
                      <th className="pb-2 font-mono font-semibold">Zone</th>
                      <th className="pb-2 font-mono font-semibold">Active Needs</th>
                      <th className="pb-2 font-mono font-semibold">Standby</th>
                      <th className="pb-2 font-mono font-semibold">Avg ETA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(summary.zoneReadiness || []).map((row) => (
                      <tr key={row.zone} className="hover:bg-paper">
                        <td className="py-2.5 font-semibold text-ink-900">{row.zone}</td>
                        <td className="py-2.5 font-mono text-ink-900">{row.activeNeeds}</td>
                        <td className="py-2.5 font-mono font-semibold">
                          <span
                            className={
                              row.standbyVolunteers === 0 ? 'text-rescue-red-text' : 'text-leaf-text'
                            }
                          >
                            {row.standbyVolunteers}
                          </span>
                        </td>
                        <td className="py-2.5 font-mono text-text-secondary">
                          {row.avgEtaMins} mins
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="font-heading text-22 font-bold text-ink-900">
            Hub Relief Inventory
          </h2>

          {loading && resources.length === 0 ? (
            <Loader label="Loading relief inventory..." />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {resources.map((res) => (
                <article
                  key={res.id}
                  className="flex flex-col justify-between rounded border border-border bg-surface p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="rounded-xs bg-paper-200 p-2 text-ink-900">
                          <Package className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <span className="font-mono text-14 text-text-secondary">{res.id}</span>
                          <h3 className="font-heading text-18 font-bold text-ink-900">
                            {res.name}
                          </h3>
                        </div>
                      </div>
                      <span className="rounded-pill border border-border bg-paper-200 px-2.5 py-0.5 font-mono text-14 font-semibold text-ink-900">
                        {res.availableUnits} {res.unit} free
                      </span>
                    </div>

                    <p className="mt-3 text-14 text-text-secondary">
                      Staging hub: <strong className="text-ink-900">{res.zone}</strong> | Already
                      allocated: <strong className="text-ink-900">{res.allocatedUnits}</strong>{' '}
                      {res.unit}
                    </p>
                  </div>

                  {canAllocate && emergencies.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <select
                        aria-label={`Select incident for ${res.name}`}
                        value={selectedIncidentByResource[res.id] || emergencies[0]?.id || ''}
                        onChange={(e) =>
                          setSelectedIncidentByResource((prev) => ({
                            ...prev,
                            [res.id]: e.target.value,
                          }))
                        }
                        className="min-h-[44px] flex-1 rounded border border-border-input bg-white px-3 py-1.5 text-14 text-ink-900"
                      >
                        {emergencies.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.id} - {item.locality}
                          </option>
                        ))}
                      </select>

                      <Button
                        size="sm"
                        variant="navy"
                        disabled={busyId === res.id || res.availableUnits < 2}
                        onClick={() => handleAllocate(res)}
                      >
                        Allocate 2 {res.unit}
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </CoordinatorLayout>
  );
}
