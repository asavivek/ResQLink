import { useCallback, useEffect, useMemo, useState } from 'react';
import { CoordinatorLayout } from '../../components/layout/CoordinatorLayout';
import { Button } from '../../components/common/Button';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { dispatchService } from '../../services/dispatchService';
import { can } from '../../utils/permissions';
import { CriticalAlertsPanel } from './components/CriticalAlertsPanel';

const FILTER_TABS = ['All', 'Unacknowledged', 'Escalated'];

export function CoordinatorEscalations() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [busyAlertId, setBusyAlertId] = useState(null);

  const canRead = can(user, 'emergency:read_all');
  const canEscalate = can(user, 'emergency:escalate');

  const loadAlerts = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError('');
    try {
      const data = await dispatchService.listAlerts(user);
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Could not load alerts.');
    } finally {
      setLoading(false);
    }
  }, [canRead, user]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const filteredAlerts = useMemo(() => {
    if (filter === 'Unacknowledged') return alerts.filter((a) => !a.acknowledged);
    if (filter === 'Escalated') return alerts.filter((a) => Boolean(a.escalatedTo));
    return alerts;
  }, [alerts, filter]);

  async function handleAcknowledge(alertId) {
    setBusyAlertId(alertId);
    setError('');
    try {
      await dispatchService.acknowledgeAlert(user, alertId);
      await loadAlerts();
    } catch (err) {
      setError(err?.message || 'Could not acknowledge alert.');
    } finally {
      setBusyAlertId(null);
    }
  }

  async function handleEscalate(alertId) {
    setBusyAlertId(alertId);
    setError('');
    try {
      await dispatchService.escalateAlert(user, alertId, 'Senior Command');
      await loadAlerts();
    } catch (err) {
      setError(err?.message || 'Could not escalate alert.');
    } finally {
      setBusyAlertId(null);
    }
  }

  return (
    <CoordinatorLayout
      breadcrumbs={[
        { label: 'Coordination desk', to: '/coordinator/dashboard' },
        { label: 'Escalations' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1 className="text-28 font-bold text-ink-900">
              Critical Alerts and Escalations
            </h1>
            <p className="mt-1 text-16 text-text-secondary">
              Review SLA watch items, acknowledge warnings, and escalate to senior command
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((tab) => (
              <Button
                key={tab}
                size="sm"
                variant={filter === tab ? 'navy' : 'outline'}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </Button>
            ))}
          </div>
        </div>

        {error && <ErrorBanner title="Alerts error" message={error} />}

        {loading && alerts.length === 0 ? (
          <Loader label="Loading critical alerts..." />
        ) : (
          <CriticalAlertsPanel
            alerts={filteredAlerts}
            onAcknowledge={handleAcknowledge}
            onEscalate={handleEscalate}
            canEscalate={canEscalate}
            busyAlertId={busyAlertId}
          />
        )}
      </div>
    </CoordinatorLayout>
  );
}
