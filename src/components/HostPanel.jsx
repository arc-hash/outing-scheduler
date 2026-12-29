// === [HOST BLOCK 1: IMPORTS AND STATE] START ===
import React, { useEffect, useState } from "react";
import { TIME_SLOTS, formatSlotLabel } from "../utils/scheduleLogic";
import { DEFAULT_THEME_ID, THEMES, getThemeById } from "../utils/themes";

export default function HostPanel({
  event,
  schedule,
  onSaveSettings,
  onSelectTheme,
  onUnlockSchedule,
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
  const [themeId, setThemeId] = useState(event.themeId || DEFAULT_THEME_ID);
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    setTitle(event.title || "");
    setDateRangeStart(event.dateRangeStart || event.defaultDate || "");
    setDateRangeEnd(event.dateRangeEnd || "");
    setIncludeTime(event.includeTime !== false);
    setDefaultTimeSlot(event.defaultTimeSlot || TIME_SLOTS[0]);
    setThemeId(event.themeId || DEFAULT_THEME_ID);
  }, [
    event.title,
    event.dateRangeStart,
    event.dateRangeEnd,
    event.defaultDate,
    event.includeTime,
    event.defaultTimeSlot,
    event.themeId,
  ]);

  const activeTheme = getThemeById(themeId);

  const handleThemePick = (nextId) => {
    setThemeId(nextId);
    if (onSelectTheme) {
      onSelectTheme(nextId);
    }
  };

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
      themeId,
    });
    setSavedNotice("Settings saved!");
    setTimeout(() => setSavedNotice(""), 2200);
  };
// === [HOST BLOCK 1: IMPORTS AND STATE] END ===

  return (
    <section className="card host-card">
      <button
        type="button"
        className="host-toggle"
        onClick={() => setOpen((p) => !p)}
      >
        <span>Host Controls</span>
        <span className="hint">{open ? "Hide" : "Show settings"}</span>
      </button>

      {/* === [HOST BLOCK 2: OUTING SETTINGS FORM] START === */}
      {open && (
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

          {/* === [HOST BLOCK 3: COLOR THEME PICKER] START === */}
          <div className="field">
            <div className="field-row">
              <label>Outing Color Theme</label>
              <span className="hint">{activeTheme.name}</span>
            </div>
            <div className="theme-grid">
              {THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.name}
                    aria-label={`Theme: ${t.name}`}
                    aria-pressed={selected}
                    onClick={() => handleThemePick(t.id)}
                    className={`theme-swatch ${selected ? "theme-swatch-active" : ""}`}
                    style={{
                      "--swatch-bg": t.vars["--surface-elevated"],
                      "--swatch-accent": t.swatch,
                    }}
                  >
                    <span className="theme-swatch-dot" />
                  </button>
                );
              })}
            </div>
          </div>
          {/* === [HOST BLOCK 3: COLOR THEME PICKER] END === */}

          {savedNotice && <p className="form-saved">{savedNotice}</p>}

          <div className="host-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={busy}
            >
              Save Settings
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
      {/* === [HOST BLOCK 2: OUTING SETTINGS FORM] END === */}
    </section>
  );
}
