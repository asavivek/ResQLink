import { MapPin, Navigation, Phone, Users, X } from 'lucide-react';
import { PriorityTag } from '../../../../components/common/PriorityTag';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { CATEGORY_MAP } from '../../../../utils/constants';
import { formatCoordinates } from '../../../../utils/formatters';

export function MapDetailDrawer({
  selectedItem,
  onClose,
  availableVolunteers = [],
  assignedVolunteer = null,
  onAssignVolunteer,
  canManageAssignment = false,
  busy = false,
}) {
  if (!selectedItem) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded border border-border bg-surface p-6 text-center">
        <MapPin className="h-8 w-8 text-ink-500" aria-hidden="true" />
        <h2 className="mt-3 font-heading text-18 font-bold text-ink-900">Select a Map Pin</h2>
        <p className="mt-1 text-14 text-text-secondary">
          Click any incident or volunteer marker on the map to inspect coordinates or dispatch a responder.
        </p>
      </div>
    );
  }

  const { kind, data } = selectedItem;
  const catLabel = kind === 'need' ? CATEGORY_MAP[data.category]?.label || data.category : '';

  return (
    <div className="flex h-full flex-col justify-between rounded border border-border bg-surface p-5">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
          <div>
            <span className="font-mono text-14 font-semibold uppercase text-text-secondary">
              {kind === 'need' ? 'Incident' : 'Volunteer'} | {data.id}
            </span>
            <h2 className="mt-1 font-heading text-18 font-bold text-ink-900">
              {kind === 'need' ? `${catLabel} - ${data.locality}` : data.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pin details"
            className="rounded p-1.5 text-ink-500 hover:bg-paper-200 hover:text-ink-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {kind === 'need' ? (
            <>
              <PriorityTag priority={data.priority} />
              <StatusBadge status={data.status} compact />
            </>
          ) : (
            <span className="rounded-pill border border-border bg-paper-200 px-3 py-1 font-mono text-14 font-semibold text-ink-900">
              {data.status}
            </span>
          )}
        </div>

        {kind === 'need' ? (
          <div className="mt-4 space-y-3 text-14 text-text-secondary">
            <p className="leading-relaxed text-text-primary">{data.description}</p>
            <div className="space-y-1.5 rounded border border-border bg-paper p-3">
              <p>
                <strong className="text-ink-900">Address:</strong> {data.address || data.locality}
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-ink-500" aria-hidden="true" />
                <span>
                  <strong className="text-ink-900">{data.affectedCount ?? 1}</strong> affected
                </span>
              </p>
              {data.coordinates && (
                <p className="font-mono text-14 text-text-secondary">
                  Coords: {formatCoordinates(data.coordinates)}
                </p>
              )}
            </div>

            {assignedVolunteer && (
              <div className="rounded border border-sky bg-sky-tint p-3">
                <p className="font-mono text-14 font-semibold uppercase text-sky-text">
                  Assigned Responder
                </p>
                <p className="mt-1 font-semibold text-ink-900">
                  {assignedVolunteer.name} ({assignedVolunteer.id})
                </p>
                <p className="text-14 text-text-secondary">
                  {assignedVolunteer.role} | {assignedVolunteer.status}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3 text-14 text-text-secondary">
            <p className="font-medium text-ink-900">{data.role}</p>
            <div className="flex flex-wrap gap-1.5">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-xs border border-border bg-paper-200 px-2 py-0.5 text-14 text-ink-900"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="space-y-1.5 rounded border border-border bg-paper p-3">
              <p>
                <strong className="text-ink-900">Sector:</strong> {data.zone}
              </p>
              <p className="flex items-center gap-1.5 font-mono">
                <Phone className="h-4 w-4 text-ink-500" aria-hidden="true" />
                {data.phone}
              </p>
              <p className="flex items-center gap-1.5">
                <Navigation className="h-4 w-4 text-ink-500" aria-hidden="true" />
                {data.activeEmergencyId
                  ? `Active Mission: ${data.activeEmergencyId}`
                  : 'Standby for dispatch'}
              </p>
              {data.coordinates && (
                <p className="font-mono text-14 text-text-secondary">
                  Coords: {formatCoordinates(data.coordinates)}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {kind === 'need' && data.status !== 'RESOLVED' && canManageAssignment && (
        <div className="mt-5 border-t border-border pt-4">
          <label
            htmlFor="map-dispatch-select"
            className="block text-14 font-semibold text-ink-900"
          >
            Quick Dispatch Volunteer
          </label>
          <select
            id="map-dispatch-select"
            disabled={busy || availableVolunteers.length === 0}
            value=""
            onChange={(e) => onAssignVolunteer?.(data.id, e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded border border-border-input bg-white px-3 py-2 text-14 text-ink-900 disabled:opacity-55"
          >
            <option value="">
              {availableVolunteers.length === 0
                ? 'No standby volunteers available'
                : 'Select standby volunteer to dispatch...'}
            </option>
            {availableVolunteers.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} - {v.zone} ({v.skills[0]})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
