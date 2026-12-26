import React from "react";
import { formatDisplayDate, formatSlotLabel } from "../utils/scheduleLogic";

export default function SummaryCard({ event, schedule, onCopyLink, copied }) {
  const {
    includeTime,
    counts,
    activeDate,
    activeSlot,
    isLocked,
    hasRawConflicts,
    isConflictResolved,
  } = schedule;

  return (
    <section className="card summary-card">
      <div className="summary-header">
        <div>
          <span className="eyebrow">Group Outing</span>
          <h1>{event.title || "Group Outing"}</h1>
          {event.dateRangeStart && event.dateRangeEnd && (
            <p className="range-subtitle">
              Window: {formatDisplayDate(event.dateRangeStart)} –{" "}
              {formatDisplayDate(event.dateRangeEnd)}
            </p>
          )}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCopyLink}>
          {copied ? "Copied!" : "Share Link"}
        </button>
      </div>

      <div
        className={`winning-box ${
          hasRawConflicts && !isConflictResolved ? "winning-box-conflict" : ""
        }`}
      >
        <div className="winning-meta">
          <span className={`badge ${isLocked ? "badge-locked" : "badge-auto"}`}>
            {isLocked ? "Locked Final Schedule" : "Best Match"}
          </span>
          {hasRawConflicts && !isConflictResolved && (
            <span className="badge badge-danger">Conflict</span>
          )}
        </div>
        <div className="winning-datetime">
          <span>{formatDisplayDate(activeDate)}</span>
          {includeTime && activeSlot && (
            <>
              <span className="dot">•</span>
              <span>{formatSlotLabel(activeSlot)}</span>
            </>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-value stat-yes">{counts.yes}</span>
          <span className="stat-label">Yes</span>
        </div>
        <div className="stat-item">
          <span className="stat-value stat-cant">{counts.cant}</span>
          <span className="stat-label">Can't make it</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{counts.total}</span>
          <span className="stat-label">Total</span>
        </div>
      </div>
    </section>
  );
}
