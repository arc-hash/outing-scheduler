// === [TABLE BLOCK 1: IMPORTS AND STATE] START ===
import React, { useState } from "react";
import {
  formatCompactDates,
  formatSlotLabel,
  getManilaTodayIso,
} from "../utils/scheduleLogic";

export default function GuestTable({
  rsvps,
  schedule,
  isHost,
  busy,
  editingId,
  onEditGuest,
  onDeleteGuest,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pendingEditGuest, setPendingEditGuest] = useState(null);
  const todayIso = getManilaTodayIso();

  const handleRowTap = (guest) => {
    if (guest.id === editingId) return;
    setPendingEditGuest(guest);
  };

  const handleConfirmEdit = () => {
    if (!pendingEditGuest) return;
    onEditGuest(pendingEditGuest);
    setPendingEditGuest(null);
  };
// === [TABLE BLOCK 1: IMPORTS AND STATE] END ===

  return (
    <>
      {/* === [TABLE BLOCK 2: GUEST LIST TABLE] START === */}
      <section className="card guest-table-card">
        <div className="section-header">
          <h2>Guest Responses</h2>
          <span className="hint">Tap a row to edit</span>
        </div>

        {rsvps.length === 0 ? (
          <p className="empty-state">No responses yet. Be the first to add yours!</p>
        ) : (
          <div className="table-wrap">
            <table className="guest-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Dates</th>
                  {schedule.includeTime && <th>Time</th>}
                  <th>Note</th>
                  {isHost && <th></th>}
                </tr>
              </thead>
              <tbody>
                {rsvps.map((g) => {
                  const isEditing = g.id === editingId;
                  const isConflict = schedule.conflictingGuestIds.has(g.id);
                  const isConfirming = confirmDeleteId === g.id;
                  const futureDates = (g.availableDates || []).filter(
                    (d) => d >= todayIso
                  );

                  return (
                    <tr
                      key={g.id}
                      onClick={() => handleRowTap(g)}
                      className={`guest-row ${
                        isEditing ? "guest-row-editing" : ""
                      } ${isConflict ? "guest-row-conflict" : ""}`}
                    >
                      <td className="cell-name">
                        <div>{g.name}</div>
                        {isConflict && (
                          <div className="conflict-tag">Conflict</div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            g.status === "yes" ? "pill-yes" : "pill-cant"
                          }`}
                        >
                          {g.status === "yes" ? "Yes" : "Can't"}
                        </span>
                      </td>
                      <td className="cell-list">
                        {g.status === "yes"
                          ? formatCompactDates(futureDates)
                          : "\u2014"}
                      </td>
                      {schedule.includeTime && (
                        <td className="cell-list">
                          {g.status === "yes" && g.availableSlots?.length
                            ? g.availableSlots.map(formatSlotLabel).join(", ")
                            : "\u2014"}
                        </td>
                      )}
                      <td className="cell-note">{g.note || "\u2014"}</td>
                      {isHost && (
                        <td
                          className="guest-delete-cell"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConfirming ? (
                            <div className="guest-delete-wrap">
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={busy}
                                onClick={async () => {
                                  await onDeleteGuest(g.id);
                                  setConfirmDeleteId(null);
                                }}
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="guest-delete-btn"
                              title={`Delete ${g.name}`}
                              aria-label={`Delete ${g.name}`}
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(g.id)}
                            >
                              &times;
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* === [TABLE BLOCK 2: GUEST LIST TABLE] END === */}

      {/* === [TABLE BLOCK 3: CONFIRM EDIT POPUP] START === */}
      {pendingEditGuest && (
        <div
          className="modal-backdrop"
          onClick={() => setPendingEditGuest(null)}
        >
          <div
            className="card modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="modal-title">
              Are you sure you are {pendingEditGuest.name}?
            </h2>
            <p className="modal-text">
              You are about to edit what they chose.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmEdit}
              >
                Yes, I&apos;m {pendingEditGuest.name}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPendingEditGuest(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* === [TABLE BLOCK 3: CONFIRM EDIT POPUP] END === */}
    </>
  );
}
