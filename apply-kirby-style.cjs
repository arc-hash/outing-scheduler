const fs = require("fs");

// 1. Add rounded Nintendo-style font (Fredoka + Nunito) to index.html
let html = fs.readFileSync("index.html", "utf8");
if (!html.includes("fonts.googleapis.com")) {
  html = html.replace(
    "</head>",
    `  <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;600;700;800&display=swap" rel="stylesheet" />
  </head>`
  );
  fs.writeFileSync("index.html", html, "utf8");
}

// 2. Apply toned-down Nintendo/Kirby-inspired yellow theme to src/styles.css
const css = `:root {
  --bg: #171510;
  --surface: #221f18;
  --surface-elevated: #2c281f;
  --border: #433c2c;
  --border-strong: #574d36;
  --text: #fffdf5;
  --text-muted: #bfb59b;
  --accent: #facc15;
  --accent-dark: #ca8a04;
  --accent-text: #1c1708;
  --accent-soft: rgba(250, 204, 21, 0.16);
  --yes: #4ade80;
  --yes-dark: #16a34a;
  --yes-soft: rgba(74, 222, 128, 0.16);
  --danger: #fb7185;
  --danger-dark: #e11d48;
  --danger-soft: rgba(251, 113, 133, 0.16);
  --radius: 22px;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-variant-numeric: tabular-nums;
  color: var(--text);
  min-height: 100vh;
  background-color: var(--bg);
  /* Subtle muted gold star pattern (toned down) */
  background-image:
    radial-gradient(circle at 18px 18px, rgba(250, 204, 21, 0.07) 2px, transparent 2.5px),
    radial-gradient(circle at 46px 46px, rgba(250, 204, 21, 0.05) 1.5px, transparent 2px);
  background-size: 56px 56px;
}

.app-shell {
  max-width: 660px;
  margin: 0 auto;
  padding: 20px 14px 56px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.col-left,
.col-right {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  background: var(--surface);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  box-shadow: 0 6px 0 rgba(0, 0, 0, 0.32), 0 12px 24px rgba(0, 0, 0, 0.28);
}

h1,
h2 {
  font-family: "Fredoka", "Nunito", sans-serif;
  letter-spacing: 0.01em;
}

h1 {
  margin: 4px 0 0;
  font-size: 1.55rem;
  font-weight: 700;
}

h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
}

.eyebrow {
  display: inline-block;
  font-family: "Fredoka", sans-serif;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.range-subtitle {
  margin: 4px 0 0;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.hint {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.summary-header,
.section-header,
.conflict-header,
.field-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.section-header {
  margin-bottom: 14px;
}

/* Winning date card */
.winning-box {
  margin-top: 14px;
  padding: 14px 16px;
  background: var(--surface-elevated);
  border: 2px solid rgba(250, 204, 21, 0.45);
  border-radius: 16px;
}

.winning-box-conflict {
  border-color: var(--danger);
  background: var(--danger-soft);
}

.winning-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}

.winning-datetime {
  font-family: "Fredoka", sans-serif;
  font-size: 1.25rem;
  font-weight: 600;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.dot {
  color: var(--accent);
}

.badge {
  font-size: 0.72rem;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 999px;
}

.badge-auto {
  background: var(--accent-soft);
  color: var(--accent);
}

.badge-locked {
  background: var(--yes-soft);
  color: var(--yes);
}

.badge-danger {
  background: rgba(251, 113, 133, 0.25);
  color: #fecdd3;
}

/* Counters */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 14px;
}

.stat-item {
  background: var(--surface-elevated);
  border: 2px solid var(--border);
  border-radius: 16px;
  padding: 10px;
  text-align: center;
}

.stat-value {
  display: block;
  font-family: "Fredoka", sans-serif;
  font-size: 1.45rem;
  font-weight: 700;
}

.stat-yes { color: var(--yes); }
.stat-cant { color: var(--danger); }
.stat-label { font-size: 0.76rem; font-weight: 700; color: var(--text-muted); }

/* Conflict banner */
.conflict-banner {
  border-color: var(--danger);
  background: var(--danger-soft);
}

.conflict-list {
  margin: 10px 0 12px;
  padding-left: 18px;
  font-size: 0.9rem;
  line-height: 1.45;
}

.conflict-actions,
.host-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.conflict-resolved-bar {
  font-size: 0.82rem;
  color: var(--text-muted);
  padding: 10px 14px;
  border: 2px dashed var(--border);
  border-radius: 14px;
}

/* Forms */
.rsvp-form,
.host-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 0.84rem;
  font-weight: 800;
  color: var(--text-muted);
}

input[type="text"],
input[type="date"],
select {
  width: 100%;
  font-family: inherit;
  font-size: 16px;
  font-weight: 600;
  padding: 10px 14px;
  border-radius: 14px;
  border: 2px solid var(--border);
  background: var(--surface-elevated);
  color: var(--text);
  outline: none;
}

input:focus,
select:focus {
  border-color: var(--accent);
}

/* Segmented Yes / Can't */
.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.seg-btn {
  padding: 11px;
  font-family: "Fredoka", sans-serif;
  font-size: 0.98rem;
  font-weight: 600;
  border-radius: 999px;
  border: 2px solid var(--border);
  background: var(--surface-elevated);
  color: var(--text-muted);
  cursor: pointer;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.25);
  transition: transform 0.1s ease, border-color 0.15s ease;
}

.seg-yes-active {
  background: var(--yes-soft);
  border-color: var(--yes);
  color: var(--yes);
}

.seg-cant-active {
  background: var(--danger-soft);
  border-color: var(--danger);
  color: #fecdd3;
}

/* Calendar */
.calendar {
  background: var(--surface-elevated);
  border: 2px solid var(--border);
  border-radius: 16px;
  padding: 12px;
}

.calendar-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.calendar-title {
  font-family: "Fredoka", sans-serif;
  font-size: 1rem;
  font-weight: 600;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.cal-weekday {
  text-align: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--text-muted);
  padding-bottom: 4px;
}

.cal-day {
  position: relative;
  height: 44px;
  border-radius: 12px;
  border: 2px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 0.92rem;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.1s ease, border-color 0.15s ease;
}

.cal-day:hover:not(:disabled) {
  border-color: var(--accent);
}

.cal-day-active {
  border-color: var(--accent);
}

.cal-day-selected {
  background: var(--accent);
  border-color: var(--accent-dark);
  color: var(--accent-text);
  box-shadow: 0 3px 0 var(--accent-dark);
}

.cal-day-disabled {
  background: transparent;
  border-color: transparent;
  color: var(--text-muted);
  opacity: 0.3;
  cursor: not-allowed;
}

.cal-day-disabled .cal-num {
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
}

.vote-badge {
  position: absolute;
  top: 2px;
  right: 3px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 800;
  line-height: 16px;
  background: rgba(250, 204, 21, 0.22);
  color: var(--accent);
}

.cal-day-selected .vote-badge {
  background: rgba(28, 23, 8, 0.22);
  color: var(--accent-text);
}

/* Time slots */
.slots-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.slot-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 999px;
  border: 2px solid var(--border);
  background: var(--surface-elevated);
  color: var(--text);
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.1s ease, border-color 0.15s ease;
}

.slot-btn-selected {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}

.slot-count {
  font-size: 0.74rem;
  font-weight: 800;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
}

/* Toggle Switch */
.toggle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--surface-elevated);
  border: 2px solid var(--border);
}

.toggle-title {
  font-size: 0.9rem;
  font-weight: 800;
}

.switch {
  width: 48px;
  height: 28px;
  border-radius: 999px;
  border: 2px solid var(--border);
  background: var(--surface);
  padding: 2px;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.switch-on {
  background: var(--accent);
  border-color: var(--accent-dark);
  justify-content: flex-end;
}

.switch-knob {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--text);
}

.switch-on .switch-knob {
  background: var(--accent-text);
}

/* Pill Buttons (Nintendo style) */
.btn {
  border: 2px solid transparent;
  border-radius: 999px;
  font-family: "Fredoka", "Nunito", sans-serif;
  font-weight: 600;
  cursor: pointer;
  font-size: 0.96rem;
  padding: 10px 18px;
  transition: transform 0.1s ease, filter 0.15s ease;
}

.btn:active:not(:disabled),
.seg-btn:active,
.slot-btn:active,
.cal-day:active:not(:disabled) {
  transform: translateY(2px);
}

.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-sm { font-size: 0.82rem; padding: 6px 14px; }
.btn-full { width: 100%; padding: 12px; }

.btn-primary {
  background: var(--accent);
  border-color: var(--accent-dark);
  color: var(--accent-text);
  box-shadow: 0 4px 0 var(--accent-dark);
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(1.05);
}

.btn-danger {
  background: var(--danger);
  border-color: var(--danger-dark);
  color: #1c1708;
  box-shadow: 0 4px 0 var(--danger-dark);
}

.btn-ghost {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.28);
}

.form-error {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 700;
  color: #fecdd3;
}

/* Guest table */
.table-wrap { overflow-x: auto; }
.guest-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
  min-width: 440px;
}

.guest-table th,
.guest-table td {
  text-align: left;
  padding: 10px 8px;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.guest-table th {
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--text-muted);
}

.guest-row { cursor: pointer; }
.guest-row-editing { background: var(--accent-soft); }
.guest-row-conflict { background: var(--danger-soft); }

.cell-name { font-weight: 800; white-space: nowrap; }
.conflict-tag {
  display: inline-block;
  margin-top: 3px;
  font-size: 0.72rem;
  font-weight: 700;
  color: #fecdd3;
}

.status-pill {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 800;
}

.pill-yes { background: var(--yes-soft); color: var(--yes); }
.pill-cant { background: var(--danger-soft); color: #fecdd3; }
.cell-list, .cell-note { color: var(--text-muted); }
.empty-state { margin: 4px 0 0; color: var(--text-muted); font-size: 0.9rem; }

/* Host panel & history */
.host-toggle {
  width: 100%;
  background: transparent;
  border: none;
  color: var(--text);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: "Fredoka", sans-serif;
  font-size: 1.05rem;
  font-weight: 600;
  padding: 0;
  cursor: pointer;
}

.host-form {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 2px dashed var(--border);
}

.host-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.history-section {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 2px dashed var(--border);
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--surface-elevated);
  border: 2px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 0.85rem;
}

/* Photo card */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.photo-actions { display: flex; gap: 6px; }

.photo-frame {
  border-radius: 16px;
  overflow: hidden;
  border: 2px solid var(--border);
  background: var(--surface-elevated);
}

.photo-img {
  display: block;
  width: 100%;
  max-height: 360px;
  object-fit: cover;
}

.photo-dropzone {
  width: 100%;
  min-height: 168px;
  border-radius: 16px;
  border: 2px dashed rgba(250, 204, 21, 0.45);
  background: rgba(250, 204, 21, 0.05);
  color: var(--text);
  cursor: pointer;
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}

.photo-dropzone:hover:not(:disabled),
.photo-dropzone-active {
  border-color: var(--accent);
  background: rgba(250, 204, 21, 0.12);
}

.photo-plus {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-text);
  font-family: "Fredoka", sans-serif;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 40px;
}

/* Wide desktop layout */
@media (min-width: 960px) {
  .app-shell {
    max-width: 1440px;
    width: 100%;
    padding: 24px 32px 64px;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(380px, 0.85fr);
    align-items: start;
    gap: 24px;
  }

  .col-right {
    position: sticky;
    top: 24px;
  }

  .cal-day {
    height: 50px;
    font-size: 0.98rem;
  }

  .guest-table {
    font-size: 0.92rem;
  }
}

/* Mobile ordering: photo card at bottom */
@media (max-width: 959px) {
  .app-shell {
    display: flex;
    flex-direction: column;
  }

  .col-left,
  .col-right {
    display: contents;
  }

  .col-left > .summary-card { order: 1; }
  .col-left > .conflict-banner { order: 2; }
  .col-right { order: 3; }
  .col-left > .card:not(.summary-card):not(.conflict-banner):not(.photo-card):not(.host-card) { order: 4; }
  .col-left > .host-card { order: 5; }
  .col-left > .photo-card { order: 6; margin-top: 4px; }
}

@media (max-width: 480px) {
  .host-row { grid-template-columns: 1fr; }
}
`;

fs.writeFileSync("src/styles.css", css, "utf8");
console.log("Nintendo/Kirby-inspired yellow theme applied.");
