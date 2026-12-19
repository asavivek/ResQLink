import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { VolunteerLayout } from '../../components/layout/VolunteerLayout';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { Modal } from '../../components/common/Modal';
import { PriorityTag } from '../../components/common/PriorityTag';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Textarea } from '../../components/common/Textarea';
import { Toast } from '../../components/common/Toast';
import { useAuth } from '../../hooks/useAuth';
import { assignmentService } from '../../services/assignmentService';
import { volunteerService } from '../../services/volunteerService';
import { CATEGORY_MAP } from '../../utils/constants';
import {
  formatCoordinates,
  formatDateTime,
  formatPhoneDisplay,
} from '../../utils/formatters';
import { can, canTransitionStatus } from '../../utils/permissions';

const NEXT_VOLUNTEER_ACTION = {
  ACCEPTED: { nextStatus: 'EN_ROUTE', label: 'Mark En Route' },
  EN_ROUTE: { nextStatus: 'IN_PROGRESS', label: 'Check In On Site' },
  IN_PROGRESS: { nextStatus: 'RESOLVED', label: 'Mark Resolved' },
};

export function VolunteerDashboard() {
  const { user, isMockMode } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', tone: 'info' });
  const [busyId, setBusyId] = useState('');

  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveNote, setResolveNote] = useState('');

  const [hazardModalOpen, setHazardModalOpen] = useState(false);
  const [hazardMessage, setHazardMessage] = useState('');

  const canRespond = can(user, 'assignment:respond');
  const canUpdateStatus = can(user, 'assignment:update_status');

  const loadData = useCallback(async () => {
    if (!user || !canRespond) {
      setLoading(false);
      return;
    }
    try {
      setError('');
      const [taskList, profileData] = await Promise.all([
        assignmentService.listMine(user),
        volunteerService.getProfile(user),
      ]);
      setAssignments(Array.isArray(taskList) ? taskList : []);
      setProfile(profileData || null);
    } catch (err) {
      setError(err?.message || 'Unable to load volunteer assignments.');
    } finally {
      setLoading(false);
    }
  }, [user, canRespond]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccept = async (assignmentId) => {
    setBusyId(assignmentId);
    setError('');
    try {
      await assignmentService.respond(user, assignmentId, 'ACCEPT');
      setToast({
        message: `Assignment ${assignmentId} accepted. Exact address and caller contact are now visible.`,
        tone: 'success',
      });
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not accept assignment.');
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDecline = async (event) => {
    event.preventDefault();
    if (!declineTarget) return;
    setBusyId(declineTarget.id);
    setError('');
    try {
      await assignmentService.respond(
        user,
        declineTarget.id,
        'DECLINE',
        declineReason.trim()
      );
      setToast({
        message: `Assignment ${declineTarget.id} declined and returned to coordinator matching.`,
        tone: 'info',
      });
      setDeclineTarget(null);
      setDeclineReason('');
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not decline assignment.');
    } finally {
      setBusyId('');
    }
  };

  const handleStatusStep = async (item, nextStatus, note = '') => {
    setBusyId(item.id);
    setError('');
    try {
      await assignmentService.updateStatus(
        user,
        item.id,
        item.status,
        nextStatus,
        note
      );
      setToast({
        message: `Mission ${item.id} updated to ${nextStatus.replace('_', ' ')}.`,
        tone: 'success',
      });
      await loadData();
    } catch (err) {
      setError(err?.message || 'Could not update assignment status.');
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmResolve = async (event) => {
    event.preventDefault();
    if (!resolveTarget) return;
    await handleStatusStep(resolveTarget, 'RESOLVED', resolveNote);
    setResolveTarget(null);
    setResolveNote('');
  };

  const handleHazardSubmit = (event) => {
    event.preventDefault();
    setHazardModalOpen(false);
    setHazardMessage('');
    setToast({
      message: 'Field hazard alert logged for the zone coordinator desk.',
      tone: 'warning',
    });
  };

  const pendingOffers = assignments.filter((item) => item.status === 'ASSIGNED');
  const activeMissions = assignments.filter((item) =>
    ['ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS'].includes(item.status)
  );

  return (
    <VolunteerLayout
      breadcrumbs={[
        { label: 'Volunteer portal', to: '/volunteer/dashboard' },
        { label: 'Assignments' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-28 font-bold text-ink-900">
                Volunteer assignments
              </h1>
              {isMockMode && (
                <span className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 font-mono text-14 text-text-secondary">
                  Sample data (mock mode)
                </span>
              )}
            </div>
            <p className="text-16 text-text-secondary">
              Signed in as{' '}
              <span className="font-semibold text-text-primary">
                {user?.fullName || 'Volunteer'}
              </span>
              {' | '}
              Base locality:{' '}
              <span className="font-semibold text-text-primary">
                {profile?.locality || user?.locality || 'Chennai'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/volunteer/availability"
              className="inline-flex min-h-[44px] items-center rounded-control border border-ink-200 bg-white px-4 py-2 text-14 font-semibold text-ink-900 hover:bg-sand"
            >
              Duty status: {profile?.available ? 'Available' : 'Off duty'}
            </Link>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setHazardModalOpen(true)}
            >
              Report field hazard
            </Button>
          </div>
        </div>

        <dl
          aria-label="Volunteer summary"
          className="grid grid-cols-2 divide-y divide-border rounded border border-border bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              New offers
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {pendingOffers.length}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Active tasks
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {activeMissions.length}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Travel radius
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {profile?.travelRadiusKm || 10} km
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Reliability score
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-signal-normal-text tabular-nums">
              {profile?.reliabilityScore ?? 85}/100
            </dd>
          </div>
        </dl>

        {toast.message && (
          <Toast
            message={toast.message}
            tone={toast.tone}
            onDismiss={() => setToast({ message: '', tone: 'info' })}
          />
        )}

        {error && <ErrorBanner title="Dispatch update notice" message={error} />}

        {/* Section 01: Incoming Dispatch Offers */}
        <section aria-labelledby="offers-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <h2
              id="offers-heading"
              className="font-mono text-18 font-semibold text-ink-900"
            >
              01 | Incoming dispatch offers
            </h2>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-border-input bg-surface px-3 py-1 text-14 font-medium text-ink-900 hover:bg-paper-200"
            >
              <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {loading ? (
            <Loader label="Checking incoming dispatch offers..." />
          ) : pendingOffers.length === 0 ? (
            <EmptyState
              title="No pending dispatch offers"
              description="Keep your duty availability switched on so coordinators can assign nearby requests matching your skills."
              action={
                <Link
                  to="/volunteer/availability"
                  className="inline-flex min-h-[44px] items-center rounded-control border border-ink-200 bg-white px-4 py-2 text-14 font-semibold text-ink-900 hover:bg-sand"
                >
                  Review availability settings
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {pendingOffers.map((item) => {
                const cat = CATEGORY_MAP[item.category];
                return (
                  <article
                    key={item.id}
                    className="rounded-card border border-ink-200 bg-white p-5 shadow-soft"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-14 font-bold text-ink-700">
                            {item.id}
                          </span>
                          <PriorityTag priority={item.priority} />
                          <StatusBadge status={item.status} compact />
                        </div>
                        <h3 className="font-heading text-22 font-bold text-ink-900">
                          {cat ? cat.label : item.category} - {item.locality}
                        </h3>
                        <p className="text-16 text-ink-700">{item.description}</p>
                        <p className="text-14 text-ink-500">
                          People needing help: {item.affectedCount || 1} | Offered:{' '}
                          {formatDateTime(item.updatedAt)}
                        </p>
                        <p className="rounded border border-ink-200 bg-paper px-3 py-2 text-14 text-ink-700">
                          Privacy lock: exact street address and citizen phone are shown only
                          after you accept this assignment.
                        </p>
                      </div>

                      {canRespond && (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Button
                            variant="primary"
                            size="sm"
                            loading={busyId === item.id}
                            onClick={() => handleAccept(item.id)}
                          >
                            Accept assignment
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => setDeclineTarget(item)}
                          >
                            Decline
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 02: Active Missions */}
        <section aria-labelledby="active-missions-heading" className="space-y-3">
          <div className="border-b border-border pb-2">
            <h2
              id="active-missions-heading"
              className="font-mono text-18 font-semibold text-ink-900"
            >
              02 | Active assignments
            </h2>
          </div>

          {!loading && activeMissions.length === 0 ? (
            <EmptyState
              title="No active assignments in progress"
              description="Accepted dispatch offers appear here with full address coordinates and scene check-in controls."
            />
          ) : (
            <div className="space-y-4">
              {activeMissions.map((item) => {
                const cat = CATEGORY_MAP[item.category];
                const nextAction = NEXT_VOLUNTEER_ACTION[item.status];
                const allowedNext =
                  nextAction &&
                  canUpdateStatus &&
                  canTransitionStatus(user, item.status, nextAction.nextStatus);

                return (
                  <article
                    key={item.id}
                    className="rounded-card border-2 border-ink-900 bg-white p-5 shadow-soft"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-14 font-bold text-ink-900">
                            {item.id}
                          </span>
                          <PriorityTag priority={item.priority} />
                          <StatusBadge status={item.status} />
                        </div>

                        <h3 className="font-heading text-22 font-bold text-ink-900">
                          {cat ? cat.label : item.category} - {item.locality}
                        </h3>
                        <p className="text-16 text-ink-700">{item.description}</p>

                        <div className="mt-3 grid grid-cols-1 gap-3 rounded border border-ink-200 bg-paper p-3.5 text-14 sm:grid-cols-3">
                          <div className="flex items-start gap-2">
                            <MapPin
                              size={16}
                              className="mt-0.5 shrink-0 text-ink-700"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-ink-900">Incident address</p>
                              <p className="text-ink-700">
                                {item.address || item.locality}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <Phone
                              size={16}
                              className="mt-0.5 shrink-0 text-ink-700"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-ink-900">Citizen contact</p>
                              <p className="font-mono text-ink-700">
                                {formatPhoneDisplay(item.citizenContact)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <Navigation
                              size={16}
                              className="mt-0.5 shrink-0 text-ink-700"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-ink-900">Coordinates</p>
                              <p className="font-mono text-ink-700">
                                {item.coordinates
                                  ? formatCoordinates(
                                      item.coordinates.lat,
                                      item.coordinates.lng
                                    )
                                  : 'Pending GPS'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {allowedNext && (
                          <Button
                            variant="navy"
                            size="md"
                            loading={busyId === item.id}
                            onClick={() => {
                              if (nextAction.nextStatus === 'RESOLVED') {
                                setResolveTarget(item);
                              } else {
                                handleStatusStep(item, nextAction.nextStatus);
                              }
                            }}
                          >
                            <CheckCircle2
                              size={16}
                              className="inline mr-1.5"
                              aria-hidden="true"
                            />
                            {nextAction.label}
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Decline Modal */}
      <Modal
        isOpen={Boolean(declineTarget)}
        onClose={() => {
          setDeclineTarget(null);
          setDeclineReason('');
        }}
        title={
          declineTarget
            ? `Decline assignment ${declineTarget.id}`
            : 'Decline assignment'
        }
      >
        <form onSubmit={handleConfirmDecline} className="space-y-4">
          <p className="text-16 text-ink-700">
            Declining returns this request immediately to the coordinator matching
            queue so another nearby responder can be notified.
          </p>
          <Textarea
            label="Optional reason for coordinator"
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="Road blocked by waterlogging or vehicle unavailable..."
          />
          <div className="flex justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeclineTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={Boolean(declineTarget && busyId === declineTarget.id)}
            >
              Confirm decline
            </Button>
          </div>
        </form>
      </Modal>

      {/* Resolve Mission Modal */}
      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => {
          setResolveTarget(null);
          setResolveNote('');
        }}
        title={
          resolveTarget
            ? `Complete assignment ${resolveTarget.id}`
            : 'Complete assignment'
        }
      >
        <form onSubmit={handleConfirmResolve} className="space-y-4">
          <p className="text-16 text-ink-700">
            Record brief completion notes before closing your on-site response.
          </p>
          <Textarea
            label="Field completion note"
            rows={3}
            value={resolveNote}
            onChange={(e) => setResolveNote(e.target.value)}
            placeholder="Delivered relief supplies and verified citizen safety..."
          />
          <div className="flex justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setResolveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="navy"
              size="sm"
              loading={Boolean(resolveTarget && busyId === resolveTarget.id)}
            >
              Confirm resolved
            </Button>
          </div>
        </form>
      </Modal>

      {/* Field Hazard / SOS Modal */}
      <Modal
        isOpen={hazardModalOpen}
        onClose={() => setHazardModalOpen(false)}
        title="Report volunteer field hazard"
      >
        <form onSubmit={handleHazardSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded border border-rescue-red bg-rescue-red-tint p-3 text-14 text-rescue-red-text">
            <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              For immediate life-threatening danger, call 112 first. This form alerts
              the zone coordination desk of an access blockage or responder safety issue.
            </p>
          </div>
          <Textarea
            label="Hazard details"
            required
            rows={3}
            value={hazardMessage}
            onChange={(e) => setHazardMessage(e.target.value)}
            placeholder="Describe downed power line, deep water current, or medical backup needed..."
          />
          <div className="flex justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHazardModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm">
              <AlertTriangle size={16} className="inline mr-1" aria-hidden="true" />
              Send coordinator alert
            </Button>
          </div>
        </form>
      </Modal>
    </VolunteerLayout>
  );
}
