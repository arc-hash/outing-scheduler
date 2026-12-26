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
  getDefaultRange,
} from "./utils/scheduleLogic";
import SummaryCard from "./components/SummaryCard";
import ConflictBanner from "./components/ConflictBanner";
import RsvpForm from "./components/RsvpForm";
import GuestTable from "./components/GuestTable";
import HostPanel from "./components/HostPanel";
import PhotoCard from "./components/PhotoCard";

const LOCAL_ID_KEY = `outing_rsvp_id_${EVENT_ID}`;
const genId = () =>
  crypto?.randomUUID
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

export default function App() {
  const isHost = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("host") === "1";
  }, []);

  const initialRange = useMemo(() => getDefaultRange(), []);
  const [event, setEvent] = useState({
    title: "Weekend Group Outing",
    defaultDate: initialRange.dateRangeStart,
    dateRangeStart: initialRange.dateRangeStart,
    dateRangeEnd: initialRange.dateRangeEnd,
    includeTime: true,
    defaultTimeSlot: TIME_SLOTS[2],
    lockedDate: null,
    lockedTimeSlot: null,
    conflictResolvedAt: null,
  });
  const [rsvps, setRsvps] = useState([]);
  const [history, setHistory] = useState([]);
  const [editingId, setEditingId] = useState(
    () => localStorage.getItem(LOCAL_ID_KEY) || null
  );
  const [saving, setSaving] = useState(false);
  const [hostBusy, setHostBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusError, setStatusError] = useState("");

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
              title: "Weekend Group Outing",
              defaultDate: initialRange.dateRangeStart,
              dateRangeStart: initialRange.dateRangeStart,
              dateRangeEnd: initialRange.dateRangeEnd,
              includeTime: true,
              defaultTimeSlot: TIME_SLOTS[2],
              lockedDate: null,
              lockedTimeSlot: null,
              conflictResolvedAt: null,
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

  const schedule = useMemo(() => computeScheduleState(event, rsvps), [event, rsvps]);
  const editingRsvp = useMemo(
    () => rsvps.find((r) => r.id === editingId) || null,
    [rsvps, editingId]
  );

  const handleSubmitRsvp = async (payload) => {
    if (!db) return;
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
      localStorage.setItem(LOCAL_ID_KEY, id);
      setEditingId(id);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setSaving(false);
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

  const handleArchiveAndNew = async ({ title, dateRangeStart, dateRangeEnd, includeTime }) => {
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
        title: event.title || "Group Outing",
        dateRangeStart: event.dateRangeStart || "",
        dateRangeEnd: event.dateRangeEnd || "",
        finalDate: schedule.activeDate || "",
        finalTimeSlot: schedule.includeTime ? schedule.activeSlot || "" : "",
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
          title,
          dateRangeStart,
          dateRangeEnd,
          defaultDate: dateRangeStart,
          includeTime,
          lockedDate: null,
          lockedTimeSlot: null,
          conflictResolvedAt: null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      localStorage.removeItem(LOCAL_ID_KEY);
      setEditingId(null);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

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

  return (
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
          editingId={editingId}
          onEditGuest={(g) => setEditingId(g.id)}
        />
        {isHost && (
          <HostPanel
            event={event}
            schedule={schedule}
            history={history}
            busy={hostBusy}
            onSaveSettings={updateEventDoc}
            onUnlockSchedule={() =>
              updateEventDoc({ lockedDate: null, lockedTimeSlot: null })
            }
            onArchiveAndNew={handleArchiveAndNew}
          />
        )}
        <PhotoCard
          imageUrl={event.imageUrl || ""}
          isHost={isHost}
          busy={hostBusy}
          onSaveImage={(imageUrl) => updateEventDoc({ imageUrl })}
          onRemoveImage={() => updateEventDoc({ imageUrl: "" })}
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
  );
}
