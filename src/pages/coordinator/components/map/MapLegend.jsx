export function MapLegend({ layers, onToggleLayer }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center gap-4 text-14 text-ink-900">
        <span className="flex items-center gap-2 font-medium">
          <span className="h-3 w-3 rounded-full bg-rescue-red" aria-hidden="true" />
          Critical incident
        </span>
        <span className="flex items-center gap-2 font-medium">
          <span className="h-3 w-3 rounded-full bg-amber" aria-hidden="true" />
          High / Medium incident
        </span>
        <span className="flex items-center gap-2 font-medium">
          <span className="h-3 w-3 rounded-full border border-white bg-leaf" aria-hidden="true" />
          Available volunteer
        </span>
        <span className="flex items-center gap-2 font-medium">
          <span className="h-3 w-3 rounded-full border border-white bg-sky" aria-hidden="true" />
          Deployed volunteer
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-14">
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-900">
          <input
            type="checkbox"
            checked={layers.showNeeds}
            onChange={() => onToggleLayer('showNeeds')}
            className="h-4 w-4 rounded-xs border-border-input text-ink-900"
          />
          Incidents
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-900">
          <input
            type="checkbox"
            checked={layers.showVolunteers}
            onChange={() => onToggleLayer('showVolunteers')}
            className="h-4 w-4 rounded-xs border-border-input text-ink-900"
          />
          Volunteers
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-900">
          <input
            type="checkbox"
            checked={layers.showRoutes}
            onChange={() => onToggleLayer('showRoutes')}
            className="h-4 w-4 rounded-xs border-border-input text-ink-900"
          />
          Dispatch lines
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-ink-900">
          <input
            type="checkbox"
            checked={layers.hideResolved}
            onChange={() => onToggleLayer('hideResolved')}
            className="h-4 w-4 rounded-xs border-border-input text-ink-900"
          />
          Hide resolved
        </label>
      </div>
    </div>
  );
}
