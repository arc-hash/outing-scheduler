import React from "react";
import { formatDisplayDate, formatSlotLabel } from "../utils/scheduleLogic";

export default function ConflictBanner({
  schedule,
  isHost,
  onResolveConflict,
  onLockCurrent,
  busy,
}) {
  const {
    includeTime,
    hasRawConflicts,
    isConflictResolved,
    conflictingGuests,
    activeDate,
    activeSlot,
    isLocked,
  } = schedule;

  if (!hasRawConflicts) return null;

  if (isConflictResolved) {
    return (
      <div className="conflict-resolved-bar">
        <span>Conflicts marked resolved by host (re-alerts if RSVPs change).</span>
      </div>
    );
  }

  const activeLabel =
    includeTime && activeSlot
      ? `${formatDisplayDate(activeDate)} (${formatSlotLabel(activeSlot)})`
      : formatDisplayDate(activeDate);

  return (
    <section className="card conflict-banner" role="alert">
      <div className="conflict-header">
        <strong>Schedule Mismatch</strong>
        <span className="badge badge-danger">Action Needed</span>
      </div>

      <ul className="conflict-list">
        <li>
          <strong>Can't make {activeLabel}:</strong>{" "}
          {conflictingGuests.map((g) => `${g.name} (${g.reason})`).join(", ")}
        </li>
      </ul>

      {isHost && (
        <div className="conflict-actions">
          {!isLocked && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={() => onLockCurrent(activeDate, includeTime ? activeSlot : null)}
            >
              Lock {activeLabel}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={onResolveConflict}
          >
            Mark Resolved
          </button>
        </div>
      )}
    </section>
  );
}
