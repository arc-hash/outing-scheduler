import React, { useEffect, useMemo, useRef, useState } from "react";
import { TIME_SLOTS, formatSlotLabel, isDateInRange } from "../utils/scheduleLogic";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function getMonthFromIso(iso) {
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m] = iso.split("-").map(Number);
    return { year: y, month: m - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export default function RsvpForm({
  event,
  schedule,
  editingRsvp,
  onClearEditing,
  onSubmitRsvp,
  saving,
}) {
  const nameInputRef = useRef(null);
  const rangeStart = event.dateRangeStart || event.defaultDate || "";
  const rangeEnd = event.dateRangeEnd || "";
  const editingId = editingRsvp?.id || null;

  const [name, setName] = useState("");
  const [status, setStatus] = useState("yes");
  const [availableDates, setAvailableDates] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [viewMonth, setViewMonth] = useState(() => getMonthFromIso(rangeStart));

  useEffect(() => {
    setViewMonth(getMonthFromIso(rangeStart));
  }, [rangeStart]);

  useEffect(() => {
    if (editingRsvp) {
      setName(editingRsvp.name || "");
      setStatus(editingRsvp.status || "yes");
      setAvailableDates(editingRsvp.availableDates || []);
      setAvailableSlots(editingRsvp.availableSlots || []);
      setNote(editingRsvp.note || "");
    } else {
      setName("");
      setStatus("yes");
      setAvailableDates([]);
      setAvailableSlots([]);
      setNote("");
    }
    setFormError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId]);

  const handleStartNewGuest = () => {
    onClearEditing();
    setName("");
    setStatus("yes");
    setAvailableDates([]);
    setAvailableSlots([]);
    setNote("");
    setFormError("");
    setSavedMsg("");
    setTimeout(() => nameInputRef.current?.focus(), 0);
  };

  const monthTitle = useMemo(() => {
    return new Date(viewMonth.year, viewMonth.month, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(viewMonth.month + 1).padStart(2, "0");
      const dayStr = String(d).padStart(2, "0");
      cells.push({ day: d, iso: `${viewMonth.year}-${m}-${dayStr}` });
    }
    return cells;
  }, [viewMonth]);

  const toggleDate = (iso) => {
    setAvailableDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso]
    );
  };

  const toggleSlot = (slot) => {
    setAvailableSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const shiftMonth = (delta) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSavedMsg("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Please enter your name.");
      return;
    }

    const validDates = availableDates.filter((d) =>
      isDateInRange(d, rangeStart, rangeEnd)
    );

    if (status === "yes" && validDates.length === 0) {
      setFormError("Pick at least one available date.");
      return;
    }

    if (status === "yes" && schedule.includeTime && availableSlots.length === 0) {
      setFormError("Pick at least one time slot.");
      return;
    }

    const ok = await onSubmitRsvp({
      id: editingId,
      name: trimmedName,
      status,
      availableDates: status === "yes" ? validDates.sort() : [],
      availableSlots: status === "yes" && schedule.includeTime ? availableSlots : [],
      note: note.trim(),
    });

    if (ok) {
      setSavedMsg(editingId ? "Updated!" : `Saved ${trimmedName}!`);
      setTimeout(() => setSavedMsg(""), 2600);
    }
  };

  return (
    <section className="card">
      <button
        type="button"
        className="btn btn-primary btn-full rsvp-new-guest-btn"
        onClick={handleStartNewGuest}
      >
        + Make a New Guest
      </button>

      <div
        className={`rsvp-mode-banner ${
          editingRsvp ? "rsvp-mode-editing" : ""
        }`}
      >
        {editingRsvp ? (
          <>
            <span className="rsvp-mode-sub">Editing Guest</span>
            <h2 className="rsvp-mode-title">{editingRsvp.name}</h2>
          </>
        ) : (
          <h2 className="rsvp-mode-title">New Guest</h2>
        )}
      </div>

      <form className="rsvp-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="guest-name">Name</label>
          <input
            ref={nameInputRef}
            id="guest-name"
            type="text"
            placeholder="Type your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
          />
        </div>

        <div className="field">
          <label>Response</label>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${status === "yes" ? "seg-yes-active" : ""}`}
              onClick={() => setStatus("yes")}
            >
              Yes, I&apos;m in
            </button>
            <button
              type="button"
              className={`seg-btn ${status === "cant" ? "seg-cant-active" : ""}`}
              onClick={() => setStatus("cant")}
            >
              Can&apos;t make it
            </button>
          </div>
        </div>

        {status === "yes" && (
          <>
            <div className="field">
              <div className="field-row">
                <label>Pick Your Available Dates</label>
              </div>
              <div className="calendar">
                <div className="calendar-nav">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => shiftMonth(-1)}
                  >
                    Prev
                  </button>
                  <span className="calendar-title">{monthTitle}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => shiftMonth(1)}
                  >
                    Next
                  </button>
                </div>
                <div className="calendar-grid">
                  {WEEKDAYS.map((w) => (
                    <div key={w} className="cal-weekday">
                      {w}
                    </div>
                  ))}
                  {calendarCells.map((cell, i) => {
                    if (!cell) return <div key={`empty-${i}`} />;
                    const inRange = isDateInRange(cell.iso, rangeStart, rangeEnd);
                    const selected = availableDates.includes(cell.iso);
                    const isBest =
                      inRange &&
                      schedule.counts.yes > 0 &&
                      cell.iso === schedule.activeDate;
                    const votes = inRange ? schedule.dateCounts[cell.iso] || 0 : 0;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={!inRange}
                        onClick={() => toggleDate(cell.iso)}
                        className={`cal-day ${
                          !inRange ? "cal-day-disabled" : ""
                        } ${selected ? "cal-day-selected" : ""} ${
                          isBest ? "cal-day-active" : ""
                        }`}
                      >
                        <span className="cal-num">{cell.day}</span>
                        {votes > 0 && <span className="vote-badge">{votes}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {schedule.includeTime && (
              <div className="field">
                <div className="field-row">
                  <label>Available Time Slots</label>
                  <span className="hint">Tap all that work</span>
                </div>
                <div className="slots-grid">
                  {TIME_SLOTS.map((slot) => {
                    const selected = availableSlots.includes(slot);
                    const votes = schedule.slotCounts[slot] || 0;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlot(slot)}
                        className={`slot-btn ${
                          selected ? "slot-btn-selected" : ""
                        }`}
                      >
                        <span>{formatSlotLabel(slot)}</span>
                        {votes > 0 && <span className="slot-count">{votes}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        <div className="field">
          <label htmlFor="guest-note">Short Note (optional)</label>
          <input
            id="guest-note"
            type="text"
            placeholder="e.g., Might be 15 mins late"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={100}
          />
        </div>

        {formError && <p className="form-error">{formError}</p>}
        {savedMsg && <p className="form-saved">{savedMsg}</p>}

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editingRsvp
            ? "Update Response"
            : "Submit Response"}
        </button>
      </form>
    </section>
  );
}