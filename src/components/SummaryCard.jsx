// === [SUMMARY BLOCK 1: IMPORTS AND STATE] START ===
import React, { useState } from "react";
import { formatDisplayDate, formatSlotLabel } from "../utils/scheduleLogic";

export default function SummaryCard({
  event,
  schedule,
  isHost,
  busy,
  copied,
  onCopyLink,
  onArchiveOuting,
  onGoHome,
  goHomeLabel = "Gallery",
}) {
  const [confirmArchive, setConfirmArchive] = useState(false);

  const handleConfirmArchive = async () => {
    await onArchiveOuting();
    setConfirmArchive(false);
  };
// === [SUMMARY BLOCK 1: IMPORTS AND STATE] END ===

  return (
    <section className="card summary-card">
      {/* === [SUMMARY BLOCK 2: TITLE, HOST BACK BUTTON, AND ARCHIVE X] START === */}
      {isHost && onGoHome && (
        <div className="summary-host-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onGoHome}
          >
            &larr; {goHomeLabel}
          </button>
        </div>
      )}

      <div className="summary-header">
        <div className="summary-title-group">
          {isHost && (
            <button
              type="button"
              className="summary-x-btn"
              title="Archive outing"
              aria-label="Archive this outing"
              disabled={busy}
              onClick={() => setConfirmArchive((v) => !v)}
            >
              &times;
            </button>
          )}
          <h1>{event.title || "Untitled Outing"}</h1>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onCopyLink}
        >
          {copied ? "Copied!" : "Share Link"}
        </button>
      </div>

      {isHost && confirmArchive && (
        <div className="archive-confirm-bar">
          <span>
            Move <strong>{event.title || "this outing"}</strong> to Archive Folder?
          </span>
          <div className="archive-confirm-actions">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={handleConfirmArchive}
            >
              Yes, Archive
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmArchive(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {/* === [SUMMARY BLOCK 2: TITLE, HOST BACK BUTTON, AND ARCHIVE X] END === */}

      {/* === [SUMMARY BLOCK 3: BEST MATCH AND COUNTS] START === */}
      <div
        className={`winning-box ${
          schedule.hasRawConflicts && !schedule.isConflictResolved
            ? "winning-box-conflict"
            : ""
        }`}
      >
        <div className="winning-meta">
          <span
            className={`badge ${
              schedule.isLocked ? "badge-locked" : "badge-auto"
            }`}
          >
            {schedule.isLocked ? "Locked" : "Best Match"}
          </span>
          {schedule.hasRawConflicts && !schedule.isConflictResolved && (
            <span className="badge badge-danger">Conflict</span>
          )}
        </div>

        <div className="winning-datetime">
          {schedule.counts.yes === 0 && !schedule.isLocked ? (
            <span>Waiting for votes...</span>
          ) : (
            <>
              <span>{formatDisplayDate(schedule.activeDate)}</span>
              {schedule.includeTime && schedule.activeSlot && (
                <>
                  <span className="dot">&bull;</span>
                  <span>{formatSlotLabel(schedule.activeSlot)}</span>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-value stat-yes">{schedule.counts.yes}</span>
          <span className="stat-label">Yes</span>
        </div>
        <div className="stat-item">
          <span className="stat-value stat-cant">{schedule.counts.cant}</span>
          <span className="stat-label">Can&apos;t make it</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{schedule.counts.total}</span>
          <span className="stat-label">Total</span>
        </div>
      </div>
      {/* === [SUMMARY BLOCK 3: BEST MATCH AND COUNTS] END === */}
    </section>
  );
}
