import React, { useState } from "react";
import { formatSlotLabel, formatWeekdayList } from "../utils/scheduleLogic";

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

  return (
    <section className="card">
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
                <th>Days</th>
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

                return (
                  <tr
                    key={g.id}
                    onClick={() => onEditGuest(g)}
                    className={`guest-row ${isEditing ? "guest-row-editing" : ""} ${
                      isConflict ? "guest-row-conflict" : ""
                    }`}
                  >
                    <td className="cell-name">
                      <div>{g.name}</div>
                      {isConflict && (
                        <div className="conflict-tag">Doesn&apos;t match best date</div>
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
                      {g.status === "yes" ? formatWeekdayList(g.availableDates) : "—"}
                    </td>
                    {schedule.includeTime && (
                      <td className="cell-list">
                        {g.status === "yes" && g.availableSlots?.length
                          ? g.availableSlots.map(formatSlotLabel).join(", ")
                          : "—"}
                      </td>
                    )}
                    <td className="cell-note">{g.note || "—"}</td>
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
                            ✕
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
  );
}