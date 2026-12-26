import React from "react";
import { formatDisplayDate, formatSlotLabel } from "../utils/scheduleLogic";

export default function GuestTable({ rsvps, schedule, editingId, onEditGuest }) {
  const { includeTime } = schedule;
  const conflictMap = new Map(
    schedule.conflictingGuests.map((g) => [g.id, g.reason])
  );

  return (
    <section className="card">
      <div className="section-header">
        <h2>Guest Responses</h2>
        <span className="hint">Tap a row to edit</span>
      </div>

      {!rsvps.length ? (
        <p className="empty-state">No responses yet. Be the first to RSVP above.</p>
      ) : (
        <div className="table-wrap">
          <table className="guest-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>Dates</th>
                {includeTime && <th>Time</th>}
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {rsvps.map((r) => {
                const reason = conflictMap.get(r.id);
                return (
                  <tr
                    key={r.id}
                    onClick={() => onEditGuest(r)}
                    className={[
                      "guest-row",
                      reason ? "guest-row-conflict" : "",
                      r.id === editingId ? "guest-row-editing" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <td className="cell-name">
                      <div>{r.name}</div>
                      {reason && <span className="conflict-tag">{reason}</span>}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          r.status === "yes" ? "pill-yes" : "pill-cant"
                        }`}
                      >
                        {r.status === "yes" ? "Yes" : "Can't"}
                      </span>
                    </td>
                    <td className="cell-list">
                      {r.status === "yes" && r.availableDates?.length
                        ? r.availableDates.map(formatDisplayDate).join(", ")
                        : "—"}
                    </td>
                    {includeTime && (
                      <td className="cell-list">
                        {r.status === "yes" && r.availableSlots?.length
                          ? r.availableSlots.map(formatSlotLabel).join(", ")
                          : "—"}
                      </td>
                    )}
                    <td className="cell-note">{r.note || "—"}</td>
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
