import { useCallback, useEffect, useMemo, useState } from 'react';
import { CoordinatorLayout } from '../../components/layout/CoordinatorLayout';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { useAuth } from '../../hooks/useAuth';
import { dispatchService } from '../../services/dispatchService';
import { can } from '../../utils/permissions';
import { CoordinatorEmergencyMap } from './components/map/CoordinatorEmergencyMap';
import { MapDetailDrawer } from './components/map/MapDetailDrawer';
import { MapLegend } from './components/map/MapLegend';

export function CoordinatorMap() {
  const { user } = useAuth();
  const [emergencies, setEmergencies] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [layers, setLayers] = useState({
    showNeeds: true,
    showVolunteers: true,
    showRoutes: true,
    hideResolved: false,
  });

  const canRead = can(user, 'emergency:read_all');
  const canReadVolunteers = can(user, 'volunteer:read_available');
  const canManageAssignment = can(user, 'assignment:manage');

  const loadMapData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError('');
    try {
      const [queueData, volData] = await Promise.all([
        dispatchService.listQueue(user),
        canReadVolunteers ? dispatchService.listVolunteers(user) : Promise.resolve([]),
      ]);
      setEmergencies(Array.isArray(queueData) ? queueData : []);
      setVolunteers(Array.isArray(volData) ? volData : []);
    } catch (err) {
      setError(err?.message || 'Could not load map data.');
    } finally {
      setLoading(false);
    }
  }, [canRead, canReadVolunteers, user]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  const availableVolunteers = useMemo(
    () => volunteers.filter((v) => v.status === 'AVAILABLE'),
    [volunteers]
  );

  const assignedVolunteer = useMemo(() => {
    if (selectedItem?.kind !== 'need' || !selectedItem.data?.assignedVolunteer?.id) {
      return null;
    }
    return volunteers.find((v) => v.id === selectedItem.data.assignedVolunteer.id) || null;
  }, [selectedItem, volunteers]);

  function toggleLayer(key) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleAssignVolunteer(emergencyId, volunteerId) {
    if (!volunteerId || !canManageAssignment) return;
    setBusy(true);
    setError('');
    try {
      const updated = await dispatchService.manageAssignment(user, emergencyId, volunteerId);
      setSelectedItem({ kind: 'need', data: updated });
      await loadMapData();
    } catch (err) {
      setError(err?.message || 'Could not dispatch responder.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <CoordinatorLayout
      breadcrumbs={[
        { label: 'Coordination desk', to: '/coordinator/dashboard' },
        { label: 'Incident map' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">Live Incident and Responder Map</h1>
          <p className="mt-1 text-16 text-text-secondary">
            Real-time geographic overview of active incidents, responder locations, and dispatch routes
          </p>
        </div>

        {error && <ErrorBanner title="Map service notice" message={error} />}

        <MapLegend layers={layers} onToggleLayer={toggleLayer} />

        {loading && emergencies.length === 0 ? (
          <Loader label="Loading incident map..." />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <CoordinatorEmergencyMap
                emergencies={emergencies}
                volunteers={volunteers}
                layers={layers}
                selectedItem={selectedItem}
                onSelectItem={setSelectedItem}
              />
            </div>

            <div className="lg:col-span-4">
              <MapDetailDrawer
                selectedItem={selectedItem}
                onClose={() => setSelectedItem(null)}
                availableVolunteers={availableVolunteers}
                assignedVolunteer={assignedVolunteer}
                onAssignVolunteer={handleAssignVolunteer}
                canManageAssignment={canManageAssignment}
                busy={busy}
              />
            </div>
          </div>
        )}
      </div>
    </CoordinatorLayout>
  );
}
