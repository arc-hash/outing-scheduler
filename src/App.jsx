// === [APP BLOCK 1: IMPORTS] START ===
import React, { useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db, EVENT_ID, isFirebaseConfigured } from "./firebase";
import {
  TIME_SLOTS,
  computeScheduleState,
  formatSlotLabel,
  getDefaultRange,
} from "./utils/scheduleLogic";
import SummaryCard from "./components/SummaryCard";
import ConflictBanner from "./components/ConflictBanner";
import RsvpForm from "./components/RsvpForm";
import GuestTable from "./components/GuestTable";
import HostPanel from "./components/HostPanel";
import PhotoCard from "./components/PhotoCard";
import InstructionsCard from "./components/InstructionsCard";

const genId = () =>
  crypto?.randomUUID
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
// === [APP BLOCK 1: IMPORTS] END ===

// === [APP BLOCK 2: STATE AND FIREBASE LISTENERS] START ===
export default function App() {
  const isHost = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("host") === "1";
  }, []);

  const initialRange = useMemo(() => getDefaultRange(), []);
  const [event, setEvent] = useState({
    isActive: true,
    title: "Weekend Group Outing",
    defaultDate: initialRange.dateRangeStart,
    dateRangeStart: initialRange.dateRangeStart,
    dateRangeEnd: initialRange.dateRangeEnd,
    includeTime: true,
    defaultTimeSlot: TIME_SLOTS[2],
    lockedDate: null,
    lockedTimeSlot: null,
    conflictResolvedAt: null,
    imageUrl: "",
  });
  const [rsvps, setRsvps] = useState([]);
  const [history, setHistory] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [hostBusy, setHostBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusError, setStatusError] = useState("");

  const [showNewOutingForm, setShowNewOutingForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newStart, setNewStart] = useState(initialRange.dateRangeStart);
  const [newEnd, setNewEnd] = useState(initialRange.dateRangeEnd);
  const [newIncludeTime, setNewIncludeTime] = useState(true);
  const [newDefaultSlot, setNewDefaultSlot] = useState(TIME_SLOTS[2]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    const eventRef = doc(db, "events", EVENT_ID);
    const unsubEvent = onSnapshot(
      eventRef,
      (snap) => {
        if (snap.exists()) {
          setEvent((p) => ({ ...p, ...snap.data() }));
        } else {
          setDoc(
            eventRef,
            {
              isActive: true,
              title: "Weekend Group Outing",
              defaultDate: initialRange.dateRangeStart,
              dateRangeStart: initialRange.dateRangeStart,
              dateRangeEnd: initialRange.dateRangeEnd,
              includeTime: true,
              defaultTimeSlot: TIME_SLOTS[2],
              lockedDate: null,
              lockedTimeSlot: null,
              conflictResolvedAt: null,
              imageUrl: "",
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          ).catch(() => {});
        }
      },
      (e) => setStatusError(e.message)
    );

    const unsubRsvps = onSnapshot(
      query(collection(db, "events", EVENT_ID, "rsvps"), orderBy("updatedAt", "desc")),
      (snap) => setRsvps(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => setStatusError(e.message)
    );

    const unsubHistory = onSnapshot(
      query(
        collection(db, "events", EVENT_ID, "history"),
        orderBy("archivedAt", "desc")
      ),
      (snap) => setHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );

    return () => {
      unsubEvent();
      unsubRsvps();
      unsubHistory();
    };
  }, [initialRange]);

  const isActive = event.isActive !== false;
  const schedule = useMemo(() => computeScheduleState(event, rsvps), [event, rsvps]);
  const editingRsvp = useMemo(
    () => rsvps.find((r) => r.id === editingId) || null,
    [rsvps, editingId]
  );
// === [APP BLOCK 2: STATE AND FIREBASE LISTENERS] END ===

// === [APP BLOCK 3: DATABASE ACTIONS] START ===
  const handleSubmitRsvp = async (payload) => {
    if (!db) return false;
    setSaving(true);
    setStatusError("");
    try {
      const id = payload.id || genId();
      await setDoc(doc(db, "events", EVENT_ID, "rsvps", id), {
        name: payload.name,
        status: payload.status,
        availableDates: payload.availableDates,
        availableSlots: payload.availableSlots,
        note: payload.note,
        updatedAt: serverTimestamp(),
      });
      setEditingId(id);
      return true;
    } catch (e) {
      setStatusError(e.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGuest = async (guestId) => {
    if (!db) return;
    setHostBusy(true);
    setStatusError("");
    try {
      await deleteDoc(doc(db, "events", EVENT_ID, "rsvps", guestId));
      if (editingId === guestId) setEditingId(null);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const updateEventDoc = async (patch) => {
    if (!db) return;
    setHostBusy(true);
    setStatusError("");
    try {
      await setDoc(
        doc(db, "events", EVENT_ID),
        { ...patch, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleArchiveOuting = async () => {
    if (!db) return;
    setHostBusy(true);
    setStatusError("");
    try {
      const archiveId = genId();
      const snapshotRsvps = rsvps.map((r) => ({
        name: r.name || "",
        status: r.status || "yes",
        availableDates: r.availableDates || [],
        availableSlots: r.availableSlots || [],
        note: r.note || "",
      }));

      await setDoc(doc(db, "events", EVENT_ID, "history", archiveId), {
        title: event.title || "Untitled Outing",
        dateRangeStart: event.dateRangeStart || "",
        dateRangeEnd: event.dateRangeEnd || "",
        finalDate: schedule.activeDate || "",
        finalTimeSlot: schedule.includeTime ? schedule.activeSlot || "" : "",
        imageUrl: event.imageUrl || "",
        actualDate: "",
        outingNote: "",
        counts: schedule.counts,
        rsvps: snapshotRsvps,
        archivedAt: serverTimestamp(),
      });

      await Promise.all(
        rsvps.map((r) => deleteDoc(doc(db, "events", EVENT_ID, "rsvps", r.id)))
      );

      await setDoc(
        doc(db, "events", EVENT_ID),
        {
          isActive: false,
          title: "",
          imageUrl: "",
          lockedDate: null,
          lockedTimeSlot: null,
          conflictResolvedAt: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setEditingId(null);
      setShowNewOutingForm(false);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleCreateNewOuting = async (e) => {
    e.preventDefault();
    if (!db) return;
    const safeEnd = newEnd && newStart && newEnd < newStart ? newStart : newEnd;
    setHostBusy(true);
    setStatusError("");
    try {
      await setDoc(
        doc(db, "events", EVENT_ID),
        {
          isActive: true,
          title: newTitle.trim() || "New Outing",
          dateRangeStart: newStart,
          dateRangeEnd: safeEnd,
          defaultDate: newStart,
          includeTime: newIncludeTime,
          defaultTimeSlot: newDefaultSlot,
          imageUrl: "",
          lockedDate: null,
          lockedTimeSlot: null,
          conflictResolvedAt: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setNewTitle("");
      setShowNewOutingForm(false);
      setEditingId(null);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleUpdateHistoryRecord = async (historyId, { actualDate, outingNote }) => {
    if (!db) return false;
    setHostBusy(true);
    setStatusError("");
    try {
      await setDoc(
        doc(db, "events", EVENT_ID, "history", historyId),
        { actualDate, outingNote, recordUpdatedAt: serverTimestamp() },
        { merge: true }
      );
      return true;
    } catch (e) {
      setStatusError(e.message);
      return false;
    } finally {
      setHostBusy(false);
    }
  };
// === [APP BLOCK 3: DATABASE ACTIONS] END ===

// === [APP BLOCK 4: EMPTY OUTING VIEW] START ===
  if (!isFirebaseConfigured) {
    return (
      <main className="app-shell">
        <section className="card conflict-banner">
          <h2>Firebase Environment Variables Missing</h2>
          <p>Add the 6 VITE_FIREBASE_* keys to .env or Vercel.</p>
        </section>
      </main>
    );
  }

  if (!isActive) {
    return (
      <main className="app-shell app-shell-empty">
        {statusError && (
          <div className="card connection-banner">
            <strong>Connection Notice:</strong> {statusError}
          </div>
        )}

        <section className="card empty-outing-card">
          <h1 className="empty-outing-title">There are no outings at the moment.</h1>
          <p className="hint">
            {isHost
              ? "The previous outing is saved in your archive below."
              : "Check back later when the next outing is posted!"}
          </p>

          {isHost && !showNewOutingForm && (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                const def = getDefaultRange();
                setNewStart(def.dateRangeStart);
                setNewEnd(def.dateRangeEnd);
                setShowNewOutingForm(true);
              }}
            >
              + Make New Outing
            </button>
          )}

          {isHost && showNewOutingForm && (
            <form className="host-form new-outing-form" onSubmit={handleCreateNewOuting}>
              <div className="field">
                <label htmlFor="create-title">Outing Title</label>
                <input
                  id="create-title"
                  type="text"
                  placeholder="e.g., KCT, Dinner Run, Movie Night"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  maxLength={60}
                  required
                />
              </div>

              <div className="host-row">
                <div className="field">
                  <label htmlFor="create-start">Start Date</label>
                  <input
                    id="create-start"
                    type="date"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="create-end">End Date</label>
                  <input
                    id="create-end"
                    type="date"
                    min={newStart || undefined}
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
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
                  aria-checked={newIncludeTime}
                  onClick={() => setNewIncludeTime((v) => !v)}
                  className={`switch ${newIncludeTime ? "switch-on" : ""}`}
                >
                  <span className="switch-knob" />
                </button>
              </div>

              {newIncludeTime && (
                <div className="field">
                  <label htmlFor="create-slot">Default Time Slot</label>
                  <select
                    id="create-slot"
                    value={newDefaultSlot}
                    onChange={(e) => setNewDefaultSlot(e.target.value)}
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
                <button type="submit" className="btn btn-primary" disabled={hostBusy}>
                  Create Outing
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowNewOutingForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        {isHost && (
          <HostPanel
            event={event}
            schedule={schedule}
            history={history}
            isActive={false}
            busy={hostBusy}
            onSaveSettings={updateEventDoc}
            onUnlockSchedule={() =>
              updateEventDoc({ lockedDate: null, lockedTimeSlot: null })
            }
            onUpdateHistoryRecord={handleUpdateHistoryRecord}
          />
        )}
      </main>
    );
  }
// === [APP BLOCK 4: EMPTY OUTING VIEW] END ===

// === [APP BLOCK 5: MAIN PAGE LAYOUT] START ===
  return (
    <main className="app-shell">
      <div className="col-left">
        {statusError && (
          <div className="card connection-banner">
            <strong>Connection Notice:</strong> {statusError}
          </div>
        )}
        <SummaryCard
          event={event}
          schedule={schedule}
          isHost={isHost}
          busy={hostBusy}
          copied={copied}
          onArchiveOuting={handleArchiveOuting}
          onCopyLink={async () => {
            try {
              const guestUrl = `${window.location.origin}${window.location.pathname}`;
              await navigator.clipboard.writeText(guestUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        />
        <ConflictBanner
          schedule={schedule}
          isHost={isHost}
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
          isHost={isHost}
          busy={hostBusy}
          editingId={editingId}
          onEditGuest={(g) => setEditingId(g.id)}
          onDeleteGuest={handleDeleteGuest}
        />
        {isHost && (
          <HostPanel
            event={event}
            schedule={schedule}
            history={history}
            isActive={true}
            busy={hostBusy}
            onSaveSettings={updateEventDoc}
            onUnlockSchedule={() =>
              updateEventDoc({ lockedDate: null, lockedTimeSlot: null })
            }
            onUpdateHistoryRecord={handleUpdateHistoryRecord}
          />
        )}
        <PhotoCard
          imageUrl={event.imageUrl || ""}
          isHost={isHost}
          busy={hostBusy}
          onSaveImage={(imageUrl) => updateEventDoc({ imageUrl })}
          onRemoveImage={() => updateEventDoc({ imageUrl: "" })}
        />
        {!isHost && <InstructionsCard />}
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
  );
}
// === [APP BLOCK 5: MAIN PAGE LAYOUT] END ===