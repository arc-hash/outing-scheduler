// === [APP BLOCK 1: IMPORTS AND HELPERS] START ===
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
  GUEST_MAKERS,
  clearHostSession,
  getAccountDisplayName,
  loadHostSession,
  saveHostSession,
} from "./utils/accounts";
import {
  computeScheduleState,
  getOutingSlug,
  makeUniqueSlug,
  slugifyTitle,
} from "./utils/scheduleLogic";
import { DEFAULT_THEME_ID, applyThemeToDocument } from "./utils/themes";
import GalleryHome from "./components/GalleryHome";
import HostLogin from "./components/HostLogin";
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

function cleanPathname(rawPath) {
  const trimmed = String(rawPath || "/").replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function getTimestampMs(ts) {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}
// === [APP BLOCK 1: IMPORTS AND HELPERS] END ===

// === [APP BLOCK 2: ROUTING, SESSION, AND OUTINGS LISTENER] START ===
export default function App() {
  const [pathname, setPathname] = useState(() =>
    cleanPathname(window.location.pathname)
  );
  const [hostSession, setHostSession] = useState(() => loadHostSession());
  const [galleryTab, setGalleryTab] = useState("mine");
  const [viewingFriendId, setViewingFriendId] = useState(null);
  const [makerNicknames, setMakerNicknames] = useState({});

  const [allOutings, setAllOutings] = useState([]);
  const [outingsLoaded, setOutingsLoaded] = useState(false);
  const [legacyHistory, setLegacyHistory] = useState([]);

  const [rsvps, setRsvps] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [hostBusy, setHostBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusError, setStatusError] = useState("");

  const navigate = (nextPath, replace = false) => {
    const clean = cleanPathname(nextPath);
    if (replace) {
      window.history.replaceState({}, "", clean);
    } else {
      window.history.pushState({}, "", clean);
    }
    setPathname(clean);
    setEditingId(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    const onPopState = () => setPathname(cleanPathname(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Support old ?host=1 bookmarks by routing cleanly to /host or /
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("host") === "1") {
      if (hostSession) {
        navigate(pathname === "/host" ? "/" : pathname, true);
      } else {
        navigate("/host", true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live listener for all outings in Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const unsubEvents = onSnapshot(
      collection(db, "events"),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() || {};
          return {
            id: d.id,
            ownerId: data.ownerId || "admin",
            ...data,
          };
        });
        list.sort(
          (a, b) =>
            getTimestampMs(b.createdAt || b.updatedAt) -
            getTimestampMs(a.createdAt || a.updatedAt)
        );
        setAllOutings(list);
        setOutingsLoaded(true);
      },
      (e) => {
        setStatusError(e.message);
        setOutingsLoaded(true);
      }
    );

    return () => unsubEvents();
  }, []);

  // Admin-only: load legacy archive items and Guest Maker nicknames
  useEffect(() => {
    if (!isFirebaseConfigured || !db || hostSession?.role !== "admin") {
      setLegacyHistory([]);
      setMakerNicknames({});
      return;
    }

    const unsubLegacy = onSnapshot(
      query(
        collection(db, "events", EVENT_ID, "history"),
        orderBy("archivedAt", "desc")
      ),
      (snap) => {
        setLegacyHistory(
          snap.docs.map((d) => ({
            id: d.id,
            archiveKey: `legacy_${d.id}`,
            source: "legacy",
            ownerId: "admin",
            ...d.data(),
          }))
        );
      },
      () => {}
    );

    const unsubProfiles = onSnapshot(
      doc(db, "events", EVENT_ID, "meta", "hostProfiles"),
      (snap) => {
        if (snap.exists()) {
          setMakerNicknames(snap.data()?.nicknames || {});
        } else {
          setMakerNicknames({});
        }
      },
      () => {}
    );

    return () => {
      unsubLegacy();
      unsubProfiles();
    };
  }, [hostSession?.role]);

  const routeSlug = useMemo(() => {
    if (pathname === "/" || pathname === "/host") return "";
    return decodeURIComponent(pathname.slice(1)).toLowerCase();
  }, [pathname]);

  const currentOuting = useMemo(() => {
    if (!routeSlug) return null;
    return (
      allOutings.find((o) => {
        const slug = getOutingSlug(o).toLowerCase();
        return (
          slug === routeSlug ||
          o.id.toLowerCase() === routeSlug ||
          slugifyTitle(o.title || "") === routeSlug
        );
      }) || null
    );
  }, [allOutings, routeSlug]);

  // Apply the active outing's color theme (or default Golden Honey on gallery/login)
  useEffect(() => {
    if (currentOuting && !currentOuting.isArchived && currentOuting.isActive !== false) {
      applyThemeToDocument(currentOuting.themeId || DEFAULT_THEME_ID);
    } else {
      applyThemeToDocument(DEFAULT_THEME_ID);
    }
  }, [currentOuting?.id, currentOuting?.themeId, currentOuting?.isArchived, currentOuting?.isActive]);

  // Listen to RSVPs for the currently viewed outing
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentOuting?.id) {
      setRsvps([]);
      return;
    }

    const unsubRsvps = onSnapshot(
      query(
        collection(db, "events", currentOuting.id, "rsvps"),
        orderBy("updatedAt", "desc")
      ),
      (snap) => setRsvps(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (e) => setStatusError(e.message)
    );

    return () => unsubRsvps();
  }, [currentOuting?.id]);
// === [APP BLOCK 2: ROUTING, SESSION, AND OUTINGS LISTENER] END ===

// === [APP BLOCK 3: PERMISSIONS AND FILTERED LISTS] START ===
  const targetOwnerId = useMemo(() => {
    if (!hostSession) return "admin";
    if (hostSession.role === "admin" && viewingFriendId) {
      return viewingFriendId;
    }
    return hostSession.id;
  }, [hostSession, viewingFriendId]);

  const activeGalleryOutings = useMemo(() => {
    return allOutings.filter((o) => {
      const archived = o.isArchived === true || o.isActive === false;
      if (archived) return false;
      return (o.ownerId || "admin") === targetOwnerId;
    });
  }, [allOutings, targetOwnerId]);

  const archivedGalleryOutings = useMemo(() => {
    if (!hostSession) return [];
    const fromEvents = allOutings
      .filter((o) => {
        const archived = o.isArchived === true || o.isActive === false;
        if (!archived) return false;
        return (o.ownerId || "admin") === targetOwnerId;
      })
      .map((o) => ({
        id: o.id,
        archiveKey: `event_${o.id}`,
        source: "event",
        title: o.title || "Untitled Outing",
        themeId: o.themeId || DEFAULT_THEME_ID,
        imageUrl: o.imageUrl || "",
        finalDate: o.finalDate || o.lockedDate || o.dateRangeStart || "",
        finalTimeSlot: o.finalTimeSlot || o.lockedTimeSlot || "",
        actualDate: o.actualDate || "",
        outingNote: o.outingNote || "",
        counts: o.archivedCounts || { yes: 0, cant: 0, total: 0 },
        rsvps: o.archivedRsvps || [],
        archivedAt: o.archivedAt || o.updatedAt,
      }));

    const includeLegacy = hostSession.role === "admin" && targetOwnerId === "admin";
    const combined = includeLegacy ? [...fromEvents, ...legacyHistory] : fromEvents;

    combined.sort(
      (a, b) => getTimestampMs(b.archivedAt) - getTimestampMs(a.archivedAt)
    );
    return combined;
  }, [allOutings, legacyHistory, hostSession, targetOwnerId]);

  const makerStats = useMemo(() => {
    if (hostSession?.role !== "admin") return {};
    const stats = {};
    for (const maker of GUEST_MAKERS) {
      const owned = allOutings.filter((o) => (o.ownerId || "admin") === maker.id);
      const active = owned.filter(
        (o) => o.isArchived !== true && o.isActive !== false
      );
      const archived = owned.filter(
        (o) => o.isArchived === true || o.isActive === false
      );
      stats[maker.id] = {
        activeCount: active.length,
        archivedCount: archived.length,
        latestTitle: active[0]?.title || "",
      };
    }
    return stats;
  }, [allOutings, hostSession?.role]);

  const canHostCurrentOuting = useMemo(() => {
    if (!hostSession || !currentOuting) return false;
    if (hostSession.role === "admin") return true;
    return (currentOuting.ownerId || "admin") === hostSession.id;
  }, [hostSession, currentOuting]);

  const schedule = useMemo(
    () => computeScheduleState(currentOuting || {}, rsvps),
    [currentOuting, rsvps]
  );

  const editingRsvp = useMemo(
    () => rsvps.find((r) => r.id === editingId) || null,
    [rsvps, editingId]
  );

  const backToGalleryLabel = useMemo(() => {
    if (hostSession?.role === "admin" && viewingFriendId) {
      return getAccountDisplayName(viewingFriendId, makerNicknames);
    }
    return "Gallery";
  }, [hostSession?.role, viewingFriendId, makerNicknames]);
// === [APP BLOCK 3: PERMISSIONS AND FILTERED LISTS] END ===

// === [APP BLOCK 4: DATABASE ACTIONS] START ===
  const handleLoginSuccess = (account) => {
    saveHostSession(account);
    setHostSession(account);
    setGalleryTab("mine");
    setViewingFriendId(null);
    navigate("/", true);
  };

  const handleLogout = () => {
    clearHostSession();
    setHostSession(null);
    setGalleryTab("mine");
    setViewingFriendId(null);
    setMakerNicknames({});
    navigate("/", true);
  };

  const handleChangeTab = (nextTab) => {
    setGalleryTab(nextTab);
    setViewingFriendId(null);
  };

  const handleSelectFriend = (makerId) => {
    setGalleryTab("friends");
    setViewingFriendId(makerId);
  };

  const handleSaveNickname = async (makerId, nickname) => {
    if (!db || hostSession?.role !== "admin") return false;
    setHostBusy(true);
    setStatusError("");
    try {
      await setDoc(
        doc(db, "events", EVENT_ID, "meta", "hostProfiles"),
        {
          nicknames: { [makerId]: nickname },
          updatedAt: serverTimestamp(),
        },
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

  const handleCreateOuting = async ({
    title,
    dateRangeStart,
    dateRangeEnd,
    includeTime,
    defaultTimeSlot,
    themeId,
  }) => {
    if (!db || !hostSession) return false;
    setHostBusy(true);
    setStatusError("");
    try {
      const slug = makeUniqueSlug(title, allOutings);
      await setDoc(doc(db, "events", slug), {
        ownerId: hostSession.id,
        slug,
        themeId: themeId || DEFAULT_THEME_ID,
        isActive: true,
        isArchived: false,
        title,
        dateRangeStart,
        dateRangeEnd,
        defaultDate: dateRangeStart,
        includeTime,
        defaultTimeSlot,
        imageUrl: "",
        lockedDate: null,
        lockedTimeSlot: null,
        conflictResolvedAt: null,
        actualDate: "",
        outingNote: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setViewingFriendId(null);
      setGalleryTab("mine");
      navigate(`/${slug}`);
      return true;
    } catch (e) {
      setStatusError(e.message);
      return false;
    } finally {
      setHostBusy(false);
    }
  };

  const handleSubmitRsvp = async (payload) => {
    if (!db || !currentOuting?.id) return false;
    setSaving(true);
    setStatusError("");
    try {
      const id = payload.id || genId();
      await setDoc(doc(db, "events", currentOuting.id, "rsvps", id), {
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
    if (!db || !currentOuting?.id) return;
    setHostBusy(true);
    setStatusError("");
    try {
      await deleteDoc(doc(db, "events", currentOuting.id, "rsvps", guestId));
      if (editingId === guestId) setEditingId(null);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const updateCurrentOutingDoc = async (patch) => {
    if (!db || !currentOuting?.id) return;
    setHostBusy(true);
    setStatusError("");
    try {
      const nextPatch = { ...patch };
      let nextSlug = null;

      if (
        typeof patch.title === "string" &&
        patch.title.trim() &&
        patch.title.trim() !== currentOuting.title
      ) {
        nextSlug = makeUniqueSlug(patch.title.trim(), allOutings, currentOuting.id);
        nextPatch.slug = nextSlug;
      }

      await setDoc(
        doc(db, "events", currentOuting.id),
        { ...nextPatch, updatedAt: serverTimestamp() },
        { merge: true }
      );

      if (nextSlug) {
        navigate(`/${nextSlug}`, true);
      }
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleSelectOutingTheme = async (themeId) => {
    if (!db || !currentOuting?.id) return;
    applyThemeToDocument(themeId);
    try {
      await setDoc(
        doc(db, "events", currentOuting.id),
        { themeId, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      setStatusError(e.message);
    }
  };

  const handleArchiveCurrentOuting = async () => {
    if (!db || !currentOuting?.id) return;
    setHostBusy(true);
    setStatusError("");
    try {
      const snapshotRsvps = rsvps.map((r) => ({
        name: r.name || "",
        status: r.status || "yes",
        availableDates: r.availableDates || [],
        availableSlots: r.availableSlots || [],
        note: r.note || "",
      }));

      await setDoc(
        doc(db, "events", currentOuting.id),
        {
          isArchived: true,
          isActive: false,
          finalDate: schedule.activeDate || "",
          finalTimeSlot: schedule.includeTime ? schedule.activeSlot || "" : "",
          archivedCounts: schedule.counts,
          archivedRsvps: snapshotRsvps,
          archivedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      navigate("/", true);
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleRestoreOuting = async (outingId) => {
    if (!db) return;
    setHostBusy(true);
    setStatusError("");
    try {
      await setDoc(
        doc(db, "events", outingId),
        {
          isArchived: false,
          isActive: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (e) {
      setStatusError(e.message);
    } finally {
      setHostBusy(false);
    }
  };

  const handleUpdateArchiveRecord = async (item, { actualDate, outingNote }) => {
    if (!db || !item) return false;
    setHostBusy(true);
    setStatusError("");
    try {
      const ref =
        item.source === "legacy"
          ? doc(db, "events", EVENT_ID, "history", item.id)
          : doc(db, "events", item.id);
      await setDoc(
        ref,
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
// === [APP BLOCK 4: DATABASE ACTIONS] END ===

// === [APP BLOCK 5: ROUTE RENDERING] START ===
  if (!isFirebaseConfigured) {
    return (
      <main className="app-shell">
        <section className="card connection-banner">
          <h2>Firebase Environment Variables Missing</h2>
          <p>Add the 6 VITE_FIREBASE_* keys to .env or Vercel.</p>
        </section>
      </main>
    );
  }

  // /host route
  if (pathname === "/host") {
    if (!hostSession) {
      return <HostLogin onLoginSuccess={handleLoginSuccess} />;
    }
    return (
      <GalleryHome
        activeOutings={activeGalleryOutings}
        archivedOutings={archivedGalleryOutings}
        hostSession={hostSession}
        galleryTab={galleryTab}
        viewingFriendId={viewingFriendId}
        nicknames={makerNicknames}
        makerStats={makerStats}
        busy={hostBusy}
        onChangeTab={handleChangeTab}
        onSelectFriend={handleSelectFriend}
        onSaveNickname={handleSaveNickname}
        onOpenOuting={(slug) => navigate(`/${slug}`)}
        onCreateOuting={handleCreateOuting}
        onUpdateArchiveRecord={handleUpdateArchiveRecord}
        onRestoreOuting={handleRestoreOuting}
        onLogout={handleLogout}
      />
    );
  }

  // Homepage Gallery (/)
  if (pathname === "/") {
    return (
      <GalleryHome
        activeOutings={activeGalleryOutings}
        archivedOutings={archivedGalleryOutings}
        hostSession={hostSession}
        galleryTab={galleryTab}
        viewingFriendId={viewingFriendId}
        nicknames={makerNicknames}
        makerStats={makerStats}
        busy={hostBusy}
        onChangeTab={handleChangeTab}
        onSelectFriend={handleSelectFriend}
        onSaveNickname={handleSaveNickname}
        onOpenOuting={(slug) => navigate(`/${slug}`)}
        onCreateOuting={handleCreateOuting}
        onUpdateArchiveRecord={handleUpdateArchiveRecord}
        onRestoreOuting={handleRestoreOuting}
        onLogout={handleLogout}
      />
    );
  }

  // Individual Outing Page (/<slug>)
  if (!outingsLoaded) {
    return (
      <main className="app-shell app-shell-empty">
        <section className="card empty-outing-card">
          <p className="hint">Loading outing...</p>
        </section>
      </main>
    );
  }

  if (!currentOuting) {
    return (
      <main className="app-shell app-shell-empty">
        <section className="card empty-outing-card">
          <h1 className="empty-outing-title">Outing not found.</h1>
          <p className="hint">Double-check the link you were sent.</p>
          {hostSession && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/")}
            >
              &larr; Back to {backToGalleryLabel}
            </button>
          )}
        </section>
      </main>
    );
  }

  const isCurrentArchived =
    currentOuting.isArchived === true || currentOuting.isActive === false;

  if (isCurrentArchived) {
    return (
      <main className="app-shell app-shell-empty">
        <section className="card empty-outing-card">
          <h1 className="empty-outing-title">
            {currentOuting.title || "This outing"} has been archived.
          </h1>
          <p className="hint">
            {canHostCurrentOuting
              ? "You can view its full record inside the Archive Folder."
              : "This outing is no longer open for responses."}
          </p>
          {canHostCurrentOuting && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/")}
            >
              &larr; Back to {backToGalleryLabel}
            </button>
          )}
        </section>
      </main>
    );
  }

  const currentSlug = getOutingSlug(currentOuting);

  return (
    <main className="app-shell">
      <div className="col-left">
        {statusError && (
          <div className="card connection-banner">
            <strong>Connection Notice:</strong> {statusError}
          </div>
        )}
        <SummaryCard
          event={currentOuting}
          schedule={schedule}
          isHost={canHostCurrentOuting}
          busy={hostBusy}
          copied={copied}
          onGoHome={canHostCurrentOuting ? () => navigate("/") : null}
          goHomeLabel={backToGalleryLabel}
          onArchiveOuting={handleArchiveCurrentOuting}
          onCopyLink={async () => {
            try {
              const guestUrl = `${window.location.origin}/${currentSlug}`;
              await navigator.clipboard.writeText(guestUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        />
        <ConflictBanner
          schedule={schedule}
          isHost={canHostCurrentOuting}
          busy={hostBusy}
          onResolveConflict={() =>
            updateCurrentOutingDoc({ conflictResolvedAt: serverTimestamp() })
          }
          onLockCurrent={(lockedDate, lockedTimeSlot) =>
            updateCurrentOutingDoc({
              lockedDate,
              lockedTimeSlot,
              conflictResolvedAt: serverTimestamp(),
            })
          }
        />
        <GuestTable
          rsvps={rsvps}
          schedule={schedule}
          isHost={canHostCurrentOuting}
          busy={hostBusy}
          editingId={editingId}
          onEditGuest={(g) => setEditingId(g.id)}
          onDeleteGuest={handleDeleteGuest}
        />
        {canHostCurrentOuting && (
          <HostPanel
            event={currentOuting}
            schedule={schedule}
            busy={hostBusy}
            onSaveSettings={updateCurrentOutingDoc}
            onSelectTheme={handleSelectOutingTheme}
            onUnlockSchedule={() =>
              updateCurrentOutingDoc({ lockedDate: null, lockedTimeSlot: null })
            }
          />
        )}
        <PhotoCard
          imageUrl={currentOuting.imageUrl || ""}
          isHost={canHostCurrentOuting}
          busy={hostBusy}
          onSaveImage={(imageUrl) => updateCurrentOutingDoc({ imageUrl })}
          onRemoveImage={() => updateCurrentOutingDoc({ imageUrl: "" })}
        />
        {!canHostCurrentOuting && <InstructionsCard />}
      </div>
      <div className="col-right">
        <RsvpForm
          event={currentOuting}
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
// === [APP BLOCK 5: ROUTE RENDERING] END ===
