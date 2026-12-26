import React, { useEffect, useState } from "react";
import { TIME_SLOTS, formatDisplayDate, formatSlotLabel } from "../utils/scheduleLogic";

export default function HostPanel({
  event,
  schedule,
  history,
  onSaveSettings,
  onUnlockSchedule,
  onArchiveAndNew,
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

  const [newTitle, setNewTitle] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);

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

  const handleSave = async (e) => {
    e.preventDefault();
    const safeEnd =
      dateRangeEnd && dateRangeStart && dateRangeEnd < dateRangeStart
        ? dateRangeStart
        : dateRangeEnd;

    await onSaveSettings({
      title: title.trim() || "Group Outing",
      dateRangeStart,
      dateRangeEnd: safeEnd,
      defaultDate: dateRangeStart,
      includeTime,
      defaultTimeSlot,
    });
  };

  const handleArchiveSubmit = async (e) => {
    e.preventDefault();
    await onArchiveAndNew({
      title: newTitle.trim() || "New Group Outing",
      dateRangeStart: newStart || dateRangeStart,
      dateRangeEnd: newEnd || dateRangeEnd,
      includeTime,
    });
    setNewTitle("");
    setConfirmArchive(false);
  };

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
          <form onSubmit={handleSave} className="host-form">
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

          <div className="history-section">
            <div className="section-header">
              <h2>Archive & Start New Outing</h2>
              <span className="hint">Saves to history (no delete)</span>
            </div>

            {!confirmArchive ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => {
                  setNewStart(dateRangeStart);
                  setNewEnd(dateRangeEnd);
                  setConfirmArchive(true);
                }}
              >
                Move Current Outing to History
              </button>
            ) : (
              <form onSubmit={handleArchiveSubmit} className="host-form">
                <div className="field">
                  <label htmlFor="new-outing-title">Next Outing Title</label>
                  <input
                    id="new-outing-title"
                    type="text"
                    placeholder="e.g., Makati Dinner Run"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="host-row">
                  <div className="field">
                    <label htmlFor="new-start">New Start</label>
                    <input
                      id="new-start"
                      type="date"
                      value={newStart}
                      onChange={(e) => setNewStart(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="new-end">New End</label>
                    <input
                      id="new-end"
                      type="date"
                      min={newStart || undefined}
                      value={newEnd}
                      onChange={(e) => setNewEnd(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="host-actions">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    Save to History & Start New
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmArchive(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="history-section">
            <div className="section-header">
              <h2>Past Outings History</h2>
              <span className="hint">{history.length} saved</span>
            </div>
            {history.length === 0 ? (
              <p className="empty-state">No archived outings yet.</p>
            ) : (
              <div className="history-list">
                {history.map((h) => (
                  <div key={h.id} className="history-item">
                    <div>
                      <strong>{h.title}</strong>
                      <div className="hint">
                        {formatDisplayDate(h.finalDate)}
                        {h.finalTimeSlot ? ` · ${formatSlotLabel(h.finalTimeSlot)}` : ""}
                        {" · "}
                        {h.counts?.yes ?? 0} Yes / {h.counts?.cant ?? 0} Can't
                      </div>
                    </div>
                    <div className="hint">
                      {(h.rsvps || []).map((r) => r.name).join(", ") || "No RSVPs"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
