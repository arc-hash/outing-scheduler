// === [RSVP BLOCK 1: IMPORTS AND CALENDAR HELPERS] START ===
import React, { useEffect, useMemo, useRef, useState } from "react";
import { TIME_SLOTS, formatSlotLabel, isDateInRange } from "../utils/scheduleLogic";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const SHORT_MONTH_TAGS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function parseIsoLocal(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getMonthFromIso(iso) {
  const d = parseIsoLocal(iso) || new Date();
  return { year: d.getFullYear(), month: d.getMonth() };
}

function formatRangeHeader(startDate, endDate) {
  const sameMonth =
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth();
  if (sameMonth) {
    return startDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }
  const sameYear = startDate.getFullYear() === endDate.getFullYear();
  if (sameYear) {
    return `${SHORT_MONTH_TAGS[startDate.getMonth()]} \u2013 ${
      SHORT_MONTH_TAGS[endDate.getMonth()]
    } ${startDate.getFullYear()}`;
  }
  return `${SHORT_MONTH_TAGS[startDate.getMonth()]} ${startDate.getFullYear()} \u2013 ${
    SHORT_MONTH_TAGS[endDate.getMonth()]
  } ${endDate.getFullYear()}`;
}
// === [RSVP BLOCK 1: IMPORTS AND CALENDAR HELPERS] END ===

// === [RSVP BLOCK 2: FORM STATE AND HANDLERS] START ===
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
// === [RSVP BLOCK 2: FORM STATE AND HANDLERS] END ===

// === [RSVP BLOCK 3: CONTINUOUS CALENDAR DATA] START ===
  const calendarModel = useMemo(() => {
    const startDate = parseIsoLocal(rangeStart);
    const endDate = parseIsoLocal(rangeEnd);

    if (startDate && endDate && endDate >= startDate) {
      const spanDays =
        Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

      if (spanDays <= 63) {
        const gridStart = new Date(startDate);
        gridStart.setDate(startDate.getDate() - startDate.getDay());
        const gridEnd = new Date(endDate);
        gridEnd.setDate(endDate.getDate() + (6 - endDate.getDay()));

        const cells = [];
        const cur = new Date(gridStart);
        while (cur <= gridEnd) {
          const y = cur.getFullYear();
          const m = cur.getMonth();
          const d = cur.getDate();
          const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const showMonthTag = d === 1 || iso === rangeStart;
          cells.push({
            day: d,
            iso,
            monthTag: showMonthTag ? SHORT_MONTH_TAGS[m] : "",
          });
          cur.setDate(cur.getDate() + 1);
        }

        return {
          mode: "range",
          title: formatRangeHeader(startDate, endDate),
          cells,
        };
      }
    }

    const firstDay = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(viewMonth.month + 1).padStart(2, "0");
      const dayStr = String(d).padStart(2, "0");
      cells.push({
        day: d,
        iso: `${viewMonth.year}-${m}-${dayStr}`,
        monthTag: "",
      });
    }

    return {
      mode: "month",
      title: new Date(viewMonth.year, viewMonth.month, 1).toLocaleDateString(
        "en-US",
        { month: "long", year: "numeric" }
      ),
      cells,
    };
  }, [rangeStart, rangeEnd, viewMonth]);
// === [RSVP BLOCK 3: CONTINUOUS CALENDAR DATA] END ===

  return (
    <section className="card">
      {/* === [RSVP BLOCK 4: NEW GUEST BUTTON AND EDITING BANNER] START === */}
      <button
        type="button"
        className="btn btn-primary btn-full rsvp-new-guest-btn"
        onClick={handleStartNewGuest}
      >
        + Make a New Guest
      </button>

      {editingRsvp && (
        <div className="rsvp-mode-banner rsvp-mode-editing">
          <span className="rsvp-mode-sub">Editing Guest</span>
          <h2 className="rsvp-mode-title">{editingRsvp.name}</h2>
        </div>
      )}
      {/* === [RSVP BLOCK 4: NEW GUEST BUTTON AND EDITING BANNER] END === */}

      <form className="rsvp-form" onSubmit={handleSubmit}>
        {/* === [RSVP BLOCK 5: NAME AND YES/CANT FIELDS] START === */}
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
        {/* === [RSVP BLOCK 5: NAME AND YES/CANT FIELDS] END === */}

        {status === "yes" && (
          <>
            {/* === [RSVP BLOCK 6: CALENDAR RENDER] START === */}
            <div className="field">
              <div className="field-row">
                <label>Pick Your Available Dates</label>
              </div>
              <div className="calendar">
                <div
                  className={`calendar-nav ${
                    calendarModel.mode === "range" ? "calendar-nav-center" : ""
                  }`}
                >
                  {calendarModel.mode === "month" && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => shiftMonth(-1)}
                    >
                      Prev
                    </button>
                  )}
                  <span className="calendar-title">{calendarModel.title}</span>
                  {calendarModel.mode === "month" && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => shiftMonth(1)}
                    >
                      Next
                    </button>
                  )}
                </div>
                <div className="calendar-grid">
                  {WEEKDAYS.map((w) => (
                    <div key={w} className="cal-weekday">
                      {w}
                    </div>
                  ))}
                  {calendarModel.cells.map((cell, i) => {
                    if (!cell) return <div key={`empty-${i}`} />;
                    const inRange = isDateInRange(cell.iso, rangeStart, rangeEnd);
                    const selected = availableDates.includes(cell.iso);
                    const votes = inRange ? schedule.dateCounts[cell.iso] || 0 : 0;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={!inRange}
                        onClick={() => toggleDate(cell.iso)}
                        className={`cal-day ${
                          !inRange ? "cal-day-disabled" : ""
                        } ${selected ? "cal-day-selected" : ""}`}
                      >
                        {cell.monthTag && inRange && (
                          <span className="cal-month-tag">{cell.monthTag}</span>
                        )}
                        <span className="cal-num">{cell.day}</span>
                        {votes > 0 && <span className="vote-badge">{votes}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            {/* === [RSVP BLOCK 6: CALENDAR RENDER] END === */}

            {/* === [RSVP BLOCK 7: TIME SLOTS] START === */}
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
            {/* === [RSVP BLOCK 7: TIME SLOTS] END === */}
          </>
        )}

        {/* === [RSVP BLOCK 8: NOTE AND SUBMIT] START === */}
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
        {/* === [RSVP BLOCK 8: NOTE AND SUBMIT] END === */}
      </form>
    </section>
  );
}
