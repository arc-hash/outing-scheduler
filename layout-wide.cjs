const fs = require("fs");

// 1. Update src/App.jsx to wrap left/right columns for desktop
let app = fs.readFileSync("src/App.jsx", "utf8");
const oldMain = `  return (
    <main className="app-shell">
      {statusError && (
        <div className="card conflict-banner">
          <strong>Connection Notice:</strong> {statusError}
        </div>
      )}
      <SummaryCard
        event={event}
        schedule={schedule}
        copied={copied}
        onCopyLink={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
      />
      <ConflictBanner
        schedule={schedule}
        busy={hostBusy}
        onResolveConflict={() =>
          updateEventDoc({ conflictResolvedAt: serverTimestamp() })
        }
        onLockCurrent={(lockedDate, lockedTimeSlot) =>
          updateEventDoc({
            lockedDate,
            lockedTimeSlot,
            conflictResolvedAt: serverTimestamp(),
          })
        }
      />
      <RsvpForm
        event={event}
        schedule={schedule}
        editingRsvp={editingRsvp}
        onClearEditing={() => setEditingId(null)}
        onSubmitRsvp={handleSubmitRsvp}
        saving={saving}
      />
      <GuestTable
        rsvps={rsvps}
        schedule={schedule}
        editingId={editingId}
        onEditGuest={(g) => setEditingId(g.id)}
      />
      <HostPanel
        event={event}
        schedule={schedule}
        busy={hostBusy}
        onSaveSettings={updateEventDoc}
        onUnlockSchedule={() =>
          updateEventDoc({ lockedDate: null, lockedTimeSlot: null })
        }
      />
    </main>
  );`;

const newMain = `  return (
    <main className="app-shell">
      <div className="col-left">
        {statusError && (
          <div className="card conflict-banner">
            <strong>Connection Notice:</strong> {statusError}
          </div>
        )}
        <SummaryCard
          event={event}
          schedule={schedule}
          copied={copied}
          onCopyLink={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        />
        <ConflictBanner
          schedule={schedule}
          busy={hostBusy}
          onResolveConflict={() =>
            updateEventDoc({ conflictResolvedAt: serverTimestamp() })
          }
          onLockCurrent={(lockedDate, lockedTimeSlot) =>
            updateEventDoc({
              lockedDate,
              lockedTimeSlot,
              conflictResolvedAt: serverTimestamp(),
            })
          }
        />
        <GuestTable
          rsvps={rsvps}
          schedule={schedule}
          editingId={editingId}
          onEditGuest={(g) => setEditingId(g.id)}
        />
        <HostPanel
          event={event}
          schedule={schedule}
          busy={hostBusy}
          onSaveSettings={updateEventDoc}
          onUnlockSchedule={() =>
            updateEventDoc({ lockedDate: null, lockedTimeSlot: null })
          }
        />
      </div>
      <div className="col-right">
        <RsvpForm
          event={event}
          schedule={schedule}
          editingRsvp={editingRsvp}
          onClearEditing={() => setEditingId(null)}
          onSubmitRsvp={handleSubmitRsvp}
          saving={saving}
        />
      </div>
    </main>
  );`;

if (!app.includes(oldMain)) {
  console.error("Could not find main block in src/App.jsx");
  process.exit(1);
}
fs.writeFileSync("src/App.jsx", app.replace(oldMain, newMain), "utf8");

// 2. Append desktop wide-grid CSS to src/styles.css
let css = fs.readFileSync("src/styles.css", "utf8");
const desktopCss = `
/* Wide desktop layout */
.col-left,
.col-right {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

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
`;
if (!css.includes("/* Wide desktop layout */")) {
  fs.writeFileSync("src/styles.css", css + desktopCss, "utf8");
}
console.log("Desktop wide layout applied.");
