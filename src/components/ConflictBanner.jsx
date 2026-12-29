// === [CONFLICT BLOCK 1: IMPORTS AND MESSAGE BUILDER] START ===
import React from "react";
import { formatCompactDates, formatSlotLabel } from "../utils/scheduleLogic";

function buildConflictPrompt(guest, schedule) {
  if (guest.dateMiss && guest.availableDates?.length > 0) {
    return `Are you willing to go on ${formatCompactDates(
      guest.availableDates
    )} so that ${guest.name} can join?`;
  }
  if (guest.slotMiss && guest.availableSlots?.length > 0) {
    const slots = guest.availableSlots.map(formatSlotLabel).join(" or ");
    return `Are you willing to go on ${formatCompactDates([
      schedule.activeDate,
    ])} (${slots}) so that ${guest.name} can join?`;
  }
  return `Are you willing to adjust the date so that ${guest.name} can join?`;
}
// === [CONFLICT BLOCK 1: IMPORTS AND MESSAGE BUILDER] END ===

// === [CONFLICT BLOCK 2: BANNER RENDER] START ===
export default function ConflictBanner({
  schedule,
  isHost,
  busy,
  onResolveConflict,
  onLockCurrent,
}) {
  if (!schedule.hasRawConflicts) return null;

  if (schedule.isConflictResolved) {
    if (!isHost) return null;
    return (
      <div className="conflict-resolved-bar">
        Conflict marked resolved. (Hidden from guests)
      </div>
    );
  }

  return (
    <section className="card conflict-banner">
      <div className="conflict-messages">
        {schedule.conflictingGuests.map((g) => (
          <p key={g.id} className="conflict-prompt">
            {buildConflictPrompt(g, schedule)}
          </p>
        ))}
      </div>

      {isHost && (
        <div className="conflict-actions">
          {!schedule.isLocked && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() =>
                onLockCurrent(schedule.activeDate, schedule.activeSlot)
              }
            >
              Lock This Schedule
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
// === [CONFLICT BLOCK 2: BANNER RENDER] END ===
