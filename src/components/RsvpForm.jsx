import React, { useEffect, useMemo, useState } from "react";
import {
  TIME_SLOTS,
  formatDisplayDate,
  formatSlotLabel,
  isDateInRange,
  toIsoDate,
} from "../utils/scheduleLogic";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function RsvpForm({
  event,
  schedule,
  editingRsvp,
  onClearEditing,
  onSubmitRsvp,
  saving,
}) {
  const includeTime = event.includeTime !== false;
  const rangeStart = event.dateRangeStart || event.defaultDate || "";
  const rangeEnd = event.dateRangeEnd || "";

  const [name, setName] = useState("");
  const [status, setStatus] = useState("yes");
  const [availableDates, setAvailableDates] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [viewMonth, setViewMonth] = useState(() => {
    const base = rangeStart ? new Date(`${rangeStart}T00:00:00`) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    if (rangeStart) {
      const base = new Date(`${rangeStart}T00:00:00`);
      setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    }
  }, [rangeStart]);

  useEffect(() => {
    if (editingRsvp) {
      setName(editingRsvp.name || "");
      setStatus(editingRsvp.status || "yes");
      setAvailableDates(
        (editingRsvp.availableDates || []).filter((d) =>
          isDateInRange(d, rangeStart, rangeEnd)
        )
      );
      setAvailableSlots(editingRsvp.availableSlots || []);
      setNote(editingRsvp.note || "");
      setError("");
    } else {
      setName("");
      setStatus("yes");
      setAvailableDates(rangeStart ? [rangeStart] : []);
      setAvailableSlots(
        event.defaultTimeSlot ? [event.defaultTimeSlot] : [TIME_SLOTS[0]]
      );
      setNote("");
      setError("");
    }
  }, [editingRsvp, rangeStart, rangeEnd, event.defaultTimeSlot]);

  const calendarDays = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const first = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    const cells = Array.from({ length: first }, () => null);
    for (let d = 1; d <= count; d++) cells.push(toIsoDate(new Date(y, m, d)));
    return cells;
  }, [viewMonth]);

  const toggleDate = (iso) => {
    if (!isDateInRange(iso, rangeStart, rangeEnd)) return;
    setAvailableDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const toggleSlot = (slot) => {
    setAvailableSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your name before submitting.");
    if (status === "yes" && availableDates.length === 0) {
      return setError("Pick at least one available date inside the range.");
    }
    if (status === "yes" && includeTime && availableSlots.length === 0) {
      return setError("Pick at least one available time slot.");
    }

    setError("");
    await onSubmitRsvp({
      id: editingRsvp?.id || null,
      name: name.trim(),
      status,
      availableDates: status === "yes" ? availableDates : [],
      availableSlots: status === "yes" && includeTime ? availableSlots : [],
      note: note.trim(),
    });
  };

  return (
    <section className="card">
      <div className="section-header">
        <h2>{editingRsvp ? `Editing ${editingRsvp.name}` : "Your RSVP"}</h2>
        {editingRsvp && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClearEditing}
          >
            + New Guest
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="rsvp-form">
        <div className="field">
          <label htmlFor="guest-name">Name</label>
          <input
            id="guest-name"
            type="text"
            placeholder="e.g., Alex"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="name"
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
              Yes, I'm in
            </button>
            <button
              type="button"
              className={`seg-btn ${status === "cant" ? "seg-cant-active" : ""}`}
              onClick={() => setStatus("cant")}
            >
              Can't make it
            </button>
          </div>
        </div>

        {status === "yes" && (
          <>
            <div className="field">
              <div className="field-row">
                <label>Pick Your Available Dates</label>
                {rangeStart && rangeEnd && (
                  <span className="hint">
                    {formatDisplayDate(rangeStart)} – {formatDisplayDate(rangeEnd)}
                  </span>
                )}
              </div>

              <div className="calendar">
                <div className="calendar-nav">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setViewMonth(
                        new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1)
                      )
                    }
                  >
                    Prev
                  </button>
                  <span className="calendar-title">
                    {viewMonth.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setViewMonth(
                        new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1)
                      )
                    }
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
                  {calendarDays.map((iso, idx) => {
                    if (!iso) return <div key={`e-${idx}`} />;
                    const inRange = isDateInRange(iso, rangeStart, rangeEnd);
                    const selected = inRange && availableDates.includes(iso);
                    const votes = inRange ? schedule.dateCounts[iso] || 0 : 0;
                    const isTied = false;
                    const isActive = inRange && iso === schedule.activeDate;

                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={!inRange}
                        onClick={() => toggleDate(iso)}
                        className={[
                          "cal-day",
                          !inRange ? "cal-day-disabled" : "",
                          selected ? "cal-day-selected" : "",
                          isActive ? "cal-day-active" : "",
                          isTied ? "cal-day-conflict" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <span className="cal-num">{Number(iso.slice(-2))}</span>
                        {votes > 0 && <span className="vote-badge">{votes}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {includeTime && (
              <div className="field">
                <div className="field-row">
                  <label>Available Time Slots</label>
                  <span className="hint">Tap all that work</span>
                </div>
                <div className="slots-grid">
                  {TIME_SLOTS.map((slot) => {
                    const selected = availableSlots.includes(slot);
                    const votes = schedule.slotCounts[slot] || 0;
                    const isTied = false;

                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleSlot(slot)}
                        className={[
                          "slot-btn",
                          selected ? "slot-btn-selected" : "",
                          isTied ? "slot-btn-conflict" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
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

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
          {saving
            ? "Saving..."
            : editingRsvp
            ? "Update Response"
            : "Submit RSVP"}
        </button>
      </form>
    </section>
  );
}
