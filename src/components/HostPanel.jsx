// === [HOST BLOCK 1: IMPORTS AND STATE] START ===
import React, { useEffect, useState } from "react";
import {
  TIME_SLOTS,
  formatCompactDates,
  formatDisplayDate,
  formatSlotLabel,
} from "../utils/scheduleLogic";

export default function HostPanel({
  event,
  schedule,
  history,
  isActive,
  onSaveSettings,
  onUnlockSchedule,
  onUpdateHistoryRecord,
  busy,
}) {
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState(event.title || "");
  const [dateRangeStart, setDateRangeStart] = useState(event.dateRangeStart || "");
  const [dateRangeEnd, setDateRangeEnd] = useState(event.dateRangeEnd || "");
  const [includeTime, setIncludeTime] = useState(event.includeTime !== false);
  const [defaultTimeSlot, setDefaultTimeSlot] = useState(
    event.defaultTimeSlot || TIME_SLOTS[0]
  );

  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [actualDate, setActualDate] = useState("");
  const [outingNote, setOutingNote] = useState("");
  const [recordSavedMsg, setRecordSavedMsg] = useState("");

  useEffect(() => {
    setTitle(event.title || "");
    setDateRangeStart(event.dateRangeStart || event.defaultDate || "");
    setDateRangeEnd(event.dateRangeEnd || "");
    setIncludeTime(event.includeTime !== false);
    setDefaultTimeSlot(event.defaultTimeSlot || TIME_SLOTS[0]);
  }, [
    event.title,
    event.dateRangeStart,
    event.dateRangeEnd,
    event.defaultDate,
    event.includeTime,
    event.defaultTimeSlot,
  ]);

  const selectedHistory =
    history.find((h) => h.id === selectedHistoryId) || null;

  useEffect(() => {
    if (selectedHistory) {
      setActualDate(selectedHistory.actualDate || "");
      setOutingNote(selectedHistory.outingNote || "");
    } else {
      setActualDate("");
      setOutingNote("");
    }
    setRecordSavedMsg("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHistoryId]);

  const handleSave = async (e) => {
    e.preventDefault();
    const safeEnd =
      dateRangeEnd && dateRangeStart && dateRangeEnd < dateRangeStart
        ? dateRangeStart
        : dateRangeEnd;

    await onSaveSettings({
      title: title.trim() || "Untitled Outing",
      dateRangeStart,
      dateRangeEnd: safeEnd,
      defaultDate: dateRangeStart,
      includeTime,
      defaultTimeSlot,
    });
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (!selectedHistory) return;
    const ok = await onUpdateHistoryRecord(selectedHistory.id, {
      actualDate,
      outingNote: outingNote.trim(),
    });
    if (ok) {
      setRecordSavedMsg("Record saved!");
      setTimeout(() => setRecordSavedMsg(""), 2500);
    }
  };
// === [HOST BLOCK 1: IMPORTS AND STATE] END ===

  return (
    <section className="card host-card">
      <button
        type="button"
        className="host-toggle"
        onClick={() => setOpen((p) => !p)}
      >
        <span>Host Controls (Private)</span>
        <span className="hint">{open ? "Hide" : "Settings & history"}</span>
      </button>

      {open && (
        <div className="host-form">
          {/* === [HOST BLOCK 2: ACTIVE OUTING SETTINGS] START === */}
          {isActive && (
            <form onSubmit={handleSave} className="host-form host-settings-inner">
              <div className="field">
                <label htmlFor="host-title">Outing Title</label>
                <input
                  id="host-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={60}
                />
              </div>

              <div className="host-row">
                <div className="field">
                  <label htmlFor="host-start">Range Start Date</label>
                  <input
                    id="host-start"
                    type="date"
                    value={dateRangeStart}
                    onChange={(e) => setDateRangeStart(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="host-end">Range End Date</label>
                  <input
                    id="host-end"
                    type="date"
                    min={dateRangeStart || undefined}
                    value={dateRangeEnd}
                    onChange={(e) => setDateRangeEnd(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="toggle-row">
                <div>
                  <div className="toggle-title">Include Time Slots</div>
                  <div className="hint">Turn off if you only need dates</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeTime}
                  onClick={() => setIncludeTime((v) => !v)}
                  className={`switch ${includeTime ? "switch-on" : ""}`}
                >
                  <span className="switch-knob" />
                </button>
              </div>

              {includeTime && (
                <div className="field">
                  <label htmlFor="host-slot">Default Time Slot</label>
                  <select
                    id="host-slot"
                    value={defaultTimeSlot}
                    onChange={(e) => setDefaultTimeSlot(e.target.value)}
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {formatSlotLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="host-actions">
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Save Host Settings
                </button>
                {schedule.isLocked && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={onUnlockSchedule}
                  >
                    Unlock Auto-Schedule
                  </button>
                )}
              </div>
            </form>
          )}
          {/* === [HOST BLOCK 2: ACTIVE OUTING SETTINGS] END === */}

          {/* === [HOST BLOCK 3: PAST OUTINGS ARCHIVE AND RECORDS] START === */}
          <div className="history-section">
            <div className="section-header">
              <h2>Past Outings Archive</h2>
              <span className="hint">
                {selectedHistory
                  ? "View mode"
                  : `${history.length} saved · tap to view`}
              </span>
            </div>

            {selectedHistory ? (
              <div className="history-detail">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedHistoryId(null)}
                >
                  ← Back to Archive
                </button>

                <div className="history-detail-head">
                  <h3>{selectedHistory.title || "Untitled Outing"}</h3>
                  <div className="hint">
                    Planned: {formatDisplayDate(selectedHistory.finalDate)}
                    {selectedHistory.finalTimeSlot
                      ? ` · ${formatSlotLabel(selectedHistory.finalTimeSlot)}`
                      : ""}
                    {" · "}
                    {selectedHistory.counts?.yes ?? 0} Yes /{" "}
                    {selectedHistory.counts?.cant ?? 0} Can&apos;t
                  </div>
                </div>

                {selectedHistory.imageUrl && (
                  <div className="photo-frame">
                    <img
                      src={selectedHistory.imageUrl}
                      alt={selectedHistory.title}
                      className="history-photo"
                    />
                  </div>
                )}

                <div className="table-wrap">
                  <table className="guest-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Status</th>
                        <th>Dates</th>
                        <th>Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedHistory.rsvps || []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="hint">
                            No guest responses recorded.
                          </td>
                        </tr>
                      ) : (
                        (selectedHistory.rsvps || []).map((r, idx) => (
                          <tr key={`${r.name}-${idx}`}>
                            <td className="cell-name">{r.name}</td>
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
                              {r.status === "yes"
                                ? formatCompactDates(r.availableDates)
                                : "—"}
                            </td>
                            <td className="cell-note">{r.note || "—"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <form className="history-record-box" onSubmit={handleSaveRecord}>
                  <div className="field">
                    <div className="field-row">
                      <label htmlFor="actual-outing-date">
                        When did the actual outing happen?
                      </label>
                      {selectedHistory.finalDate && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setActualDate(selectedHistory.finalDate)}
                        >
                          Use planned date
                        </button>
                      )}
                    </div>
                    <input
                      id="actual-outing-date"
                      type="date"
                      value={actualDate}
                      onChange={(e) => setActualDate(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="outing-record-note">
                      Outing Note (mistakes, changes, or records)
                    </label>
                    <textarea
                      id="outing-record-note"
                      className="history-textarea"
                      rows={3}
                      placeholder="e.g., Moved to Tuesday, someone was late, split bill issue..."
                      value={outingNote}
                      onChange={(e) => setOutingNote(e.target.value)}
                    />
                  </div>

                  {recordSavedMsg && <p className="form-saved">{recordSavedMsg}</p>}

                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                  >
                    Save Record
                  </button>
                </form>
              </div>
            ) : history.length === 0 ? (
              <p className="empty-state">No archived outings yet.</p>
            ) : (
              <div className="history-list">
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className="history-item history-item-btn"
                    onClick={() => setSelectedHistoryId(h.id)}
                  >
                    <div>
                      <strong>{h.title || "Untitled Outing"}</strong>
                      <div className="hint">
                        {h.actualDate
                          ? `Actual: ${formatDisplayDate(h.actualDate)}`
                          : `Planned: ${formatDisplayDate(h.finalDate)}`}
                        {" · "}
                        {h.counts?.yes ?? 0} Yes / {h.counts?.cant ?? 0} Can&apos;t
                      </div>
                    </div>
                    <span className="hint">View →</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* === [HOST BLOCK 3: PAST OUTINGS ARCHIVE AND RECORDS] END === */}
        </div>
      )}
    </section>
  );
}