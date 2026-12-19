import { useEffect, useState } from 'react';
import { LocateFixed, ShieldCheck } from 'lucide-react';
import { VolunteerLayout } from '../../components/layout/VolunteerLayout';
import { Button } from '../../components/common/Button';
import { Chip } from '../../components/common/Chip';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/common/Loader';
import { Select } from '../../components/common/Select';
import { Toast } from '../../components/common/Toast';
import { useAuth } from '../../hooks/useAuth';
import { assignmentService } from '../../services/assignmentService';
import { volunteerService } from '../../services/volunteerService';
import { CHENNAI_LOCALITIES } from '../../utils/constants';
import { formatCoordinates, formatDateTime } from '../../utils/formatters';
import { can } from '../../utils/permissions';

const RADIUS_OPTIONS = [
  { value: '5', label: 'Within 5 km (local zone)' },
  { value: '10', label: 'Within 10 km (city district)' },
  { value: '20', label: 'Within 20 km (metro corridor)' },
  { value: '35', label: 'Within 35 km (regional response)' },
];

export function VolunteerAvailability() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', tone: 'info' });

  const [available, setAvailable] = useState(false);
  const [travelRadiusKm, setTravelRadiusKm] = useState('10');
  const [locality, setLocality] = useState('');
  const [coordinates, setCoordinates] = useState(null);
  const [locationSharingConsent, setLocationSharingConsent] = useState(false);
  const [activeTaskCount, setActiveTaskCount] = useState(0);
  const [updatedAt, setUpdatedAt] = useState('');

  const canToggle = can(user, 'volunteer:toggle_availability');

  useEffect(() => {
    let active = true;
    Promise.all([
      volunteerService.getProfile(user),
      assignmentService.listMine(user).catch(() => []),
    ])
      .then(([prof, tasks]) => {
        if (!active || !prof) return;
        setAvailable(Boolean(prof.available));
        setTravelRadiusKm(String(prof.travelRadiusKm || 10));
        setLocality(prof.locality || '');
        setCoordinates(prof.coordinates || null);
        setLocationSharingConsent(Boolean(prof.locationSharingConsent));
        setUpdatedAt(prof.updatedAt || '');
        const inFlight = (Array.isArray(tasks) ? tasks : []).filter((t) =>
          ['ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS'].includes(t.status)
        );
        setActiveTaskCount(inFlight.length);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load availability settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setError('Browser geolocation is unavailable on this device.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoordinates({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocationSharingConsent(true);
        setLocating(false);
        setToast({ message: 'Live GPS coordinates captured.', tone: 'success' });
      },
      () => {
        setError('Unable to read GPS location. Allow browser location access or enter your locality.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canToggle) return;
    setSaving(true);
    setError('');
    try {
      const updated = await volunteerService.toggleAvailability(user, {
        available,
        travelRadiusKm: Number(travelRadiusKm),
        locality,
        coordinates,
        locationSharingConsent,
      });
      setUpdatedAt(updated.updatedAt || '');
      setToast({
        message: updated.available
          ? 'Duty status saved: Available for dispatch matching.'
          : 'Duty status saved: Off duty.',
        tone: 'success',
      });
    } catch (err) {
      setError(err?.message || 'Could not save availability settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <VolunteerLayout
      breadcrumbs={[
        { label: 'Volunteer portal', to: '/volunteer/dashboard' },
        { label: 'Availability' },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">Duty availability</h1>
          <p className="mt-1 text-16 text-text-secondary">
            Control when the matching engine includes you for dispatch offers and how
            far you can travel from your current locality.
          </p>
        </div>

        {toast.message && (
          <Toast
            message={toast.message}
            tone={toast.tone}
            onDismiss={() => setToast({ message: '', tone: 'info' })}
          />
        )}

        {error && <ErrorBanner title="Availability notice" message={error} />}

        {loading ? (
          <Loader label="Loading duty availability..." />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-card border border-ink-200 bg-white p-6 shadow-soft space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="font-heading text-22 font-bold text-ink-900">
                    Current dispatch status
                  </h2>
                  <p className="text-14 text-ink-700">
                    {activeTaskCount > 0
                      ? `You currently have ${activeTaskCount} active assignment(s) in progress.`
                      : 'Switch on only when you are ready to accept urgent requests.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Chip
                    tone="leaf"
                    selected={available}
                    onClick={() => setAvailable(true)}
                  >
                    Available for dispatch
                  </Chip>
                  <Chip
                    tone="neutral"
                    selected={!available}
                    onClick={() => setAvailable(false)}
                  >
                    Off duty
                  </Chip>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  id="availability-radius"
                  label="Maximum travel radius"
                  options={RADIUS_OPTIONS}
                  value={travelRadiusKm}
                  onChange={(e) => setTravelRadiusKm(e.target.value)}
                />

                <Input
                  id="availability-locality"
                  label="Current staging locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Velachery, Chennai"
                  required
                />
              </div>

              <div className="space-y-2">
                <p className="text-14 font-semibold text-ink-900">
                  Quick Chennai staging areas
                </p>
                <div className="flex flex-wrap gap-2">
                  {CHENNAI_LOCALITIES.map((area) => (
                    <Chip
                      key={area}
                      tone="neutral"
                      selected={locality === `${area}, Chennai`}
                      onClick={() => setLocality(`${area}, Chennai`)}
                    >
                      {area}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="rounded border border-ink-200 bg-paper p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-16 font-semibold text-ink-900">
                      GPS distance matching
                    </p>
                    <p className="font-mono text-14 text-ink-700">
                      {coordinates
                        ? formatCoordinates(coordinates.lat, coordinates.lng)
                        : 'No live GPS coordinates stored'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    loading={locating}
                    onClick={handleCaptureGps}
                  >
                    <LocateFixed size={16} className="inline mr-1.5" aria-hidden="true" />
                    Capture my GPS
                  </Button>
                </div>

                <label className="flex items-start gap-2.5 text-14 text-ink-700">
                  <input
                    type="checkbox"
                    checked={locationSharingConsent}
                    onChange={(e) => setLocationSharingConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-ink-200"
                  />
                  <span>
                    I consent to share my staging locality and coordinates with the
                    ResQLink dispatch matcher while marked Available.
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="inline-flex items-center gap-1.5 text-14 text-ink-500">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Last updated: {formatDateTime(updatedAt)}
                </p>

                <Button type="submit" variant="primary" size="md" loading={saving}>
                  Save availability
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </VolunteerLayout>
  );
}
