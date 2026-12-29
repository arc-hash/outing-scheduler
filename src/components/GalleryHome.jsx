// === [GALLERY BLOCK 1: IMPORTS AND HELPERS] START ===
import React, { useEffect, useMemo, useRef, useState } from "react";
import { getAccountDisplayName } from "../utils/accounts";
import {
  TIME_SLOTS,
  formatCompactDates,
  formatDisplayDate,
  formatSlotLabel,
  getDefaultRange,
  getOutingSlug,
} from "../utils/scheduleLogic";
import { DEFAULT_THEME_ID, THEMES, getThemeById } from "../utils/themes";
import FriendsTab from "./FriendsTab";

function chunkArray(items, size) {
  const pages = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages.length > 0 ? pages : [[]];
}
// === [GALLERY BLOCK 1: IMPORTS AND HELPERS] END ===

// === [GALLERY BLOCK 2: STATE AND PAGE SIZING] START ===
export default function GalleryHome({
  activeOutings,
  archivedOutings,
  hostSession,
  galleryTab,
  viewingFriendId,
  nicknames,
  makerStats,
  busy,
  onChangeTab,
  onSelectFriend,
  onSaveNickname,
  onOpenOuting,
  onCreateOuting,
  onUpdateArchiveRecord,
  onRestoreOuting,
  onLogout,
}) {
  const isHost = Boolean(hostSession);
  const isAdmin = hostSession?.role === "admin";
  const isViewingFriend = isAdmin && Boolean(viewingFriendId);
  const showFriendsList = isAdmin && galleryTab === "friends" && !viewingFriendId;

  const trackRef = useRef(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 960 : false
  );

  // Archive folder & View Mode state
  const [showArchiveFolder, setShowArchiveFolder] = useState(false);
  const [selectedArchiveKey, setSelectedArchiveKey] = useState(null);
  const [actualDate, setActualDate] = useState("");
  const [outingNote, setOutingNote] = useState("");
  const [recordSavedMsg, setRecordSavedMsg] = useState("");

  // Create New Outing modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const initialRange = useMemo(() => getDefaultRange(), []);
  const [newTitle, setNewTitle] = useState("");
  const [newStart, setNewStart] = useState(initialRange.dateRangeStart);
  const [newEnd, setNewEnd] = useState(initialRange.dateRangeEnd);
  const [newIncludeTime, setNewIncludeTime] = useState(true);
  const [newDefaultSlot, setNewDefaultSlot] = useState(TIME_SLOTS[2]);
  const [newThemeId, setNewThemeId] = useState(DEFAULT_THEME_ID);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 960);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Reset archive folder and pagination when switching tabs or friend views
  useEffect(() => {
    setShowArchiveFolder(false);
    setSelectedArchiveKey(null);
    setPageIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "instant" });
    }
  }, [galleryTab, viewingFriendId]);

  const perPage = isMobile ? 6 : 12;
  const pages = useMemo(
    () => chunkArray(activeOutings, perPage),
    [activeOutings, perPage]
  );

  const selectedArchive = useMemo(
    () => archivedOutings.find((a) => a.archiveKey === selectedArchiveKey) || null,
    [archivedOutings, selectedArchiveKey]
  );

  useEffect(() => {
    if (selectedArchive) {
      setActualDate(selectedArchive.actualDate || "");
      setOutingNote(selectedArchive.outingNote || "");
    } else {
      setActualDate("");
      setOutingNote("");
    }
    setRecordSavedMsg("");
  }, [selectedArchiveKey]);

  const friendDisplayName = isViewingFriend
    ? getAccountDisplayName(viewingFriendId, nicknames)
    : "";

  const headerTitle = !isHost
    ? "Outings"
    : showFriendsList
    ? "Friends"
    : isViewingFriend
    ? `${friendDisplayName}'s Outings`
    : "My Outings";

  const scrollToPage = (idx) => {
    const clamped = Math.max(0, Math.min(pages.length - 1, idx));
    setPageIndex(clamped);
    if (trackRef.current) {
      trackRef.current.scrollTo({
        left: clamped * trackRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleTrackScroll = () => {
    if (!trackRef.current || trackRef.current.clientWidth === 0) return;
    const idx = Math.round(
      trackRef.current.scrollLeft / trackRef.current.clientWidth
    );
    if (idx !== pageIndex) setPageIndex(idx);
  };

  const handleOpenCreate = () => {
    const def = getDefaultRange();
    setNewTitle("");
    setNewStart(def.dateRangeStart);
    setNewEnd(def.dateRangeEnd);
    setNewIncludeTime(true);
    setNewDefaultSlot(TIME_SLOTS[2]);
    setNewThemeId(DEFAULT_THEME_ID);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const ok = await onCreateOuting({
      title: newTitle.trim() || "New Outing",
      dateRangeStart: newStart,
      dateRangeEnd: newEnd && newEnd < newStart ? newStart : newEnd,
      includeTime: newIncludeTime,
      defaultTimeSlot: newDefaultSlot,
      themeId: newThemeId,
    });
    if (ok) {
      setShowCreateModal(false);
    }
  };

  const handleSaveArchiveRecord = async (e) => {
    e.preventDefault();
    if (!selectedArchive) return;
    const ok = await onUpdateArchiveRecord(selectedArchive, {
      actualDate,
      outingNote: outingNote.trim(),
    });
    if (ok) {
      setRecordSavedMsg("Record saved!");
      setTimeout(() => setRecordSavedMsg(""), 2500);
    }
  };
// === [GALLERY BLOCK 2: STATE AND PAGE SIZING] END ===

  return (
    <main className="gallery-shell">
      {/* === [GALLERY BLOCK 3: TOP HEADER BAR] START === */}
      <header className="gallery-topbar">
        <div className="gallery-topbar-left">
          {isViewingFriend && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChangeTab("friends")}
            >
              &larr; Friends
            </button>
          )}
          <h1>{headerTitle}</h1>
          {isHost && !isViewingFriend && (
            <span className="badge badge-auto">
              {isAdmin ? "Admin" : "Host"}
            </span>
          )}
          {isViewingFriend && (
            <span className="badge badge-auto">
              {getAccountDisplayName(viewingFriendId, {})}
            </span>
          )}
        </div>

        {isHost && (
          <div className="gallery-topbar-actions">
            {isAdmin && (
              <div className="gallery-tab-group" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryTab === "mine" && !viewingFriendId}
                  className={`btn btn-sm ${
                    galleryTab === "mine" && !viewingFriendId
                      ? "btn-primary"
                      : "btn-ghost"
                  }`}
                  onClick={() => onChangeTab("mine")}
                >
                  My Outings
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={galleryTab === "friends" || isViewingFriend}
                  className={`btn btn-sm ${
                    galleryTab === "friends" || isViewingFriend
                      ? "btn-primary"
                      : "btn-ghost"
                  }`}
                  onClick={() => onChangeTab("friends")}
                >
                  Friends
                </button>
              </div>
            )}

            {!showFriendsList && !isViewingFriend && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleOpenCreate}
                disabled={busy}
              >
                + New Outing
              </button>
            )}

            {!showFriendsList && (
              <button
                type="button"
                className={`btn btn-sm ${
                  showArchiveFolder ? "btn-primary" : "btn-ghost"
                }`}
                onClick={() => {
                  setShowArchiveFolder((v) => !v);
                  setSelectedArchiveKey(null);
                }}
              >
                Archive Folder ({archivedOutings.length})
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onLogout}
            >
              Log Out
            </button>
          </div>
        )}
      </header>
      {/* === [GALLERY BLOCK 3: TOP HEADER BAR] END === */}

      {/* === [GALLERY BLOCK 4: FRIENDS TAB OR ARCHIVE OR GALLERY] START === */}
      {showFriendsList ? (
        <FriendsTab
          nicknames={nicknames}
          makerStats={makerStats}
          busy={busy}
          onSaveNickname={onSaveNickname}
          onOpenFriendGallery={onSelectFriend}
        />
      ) : isHost && showArchiveFolder ? (
        <section className="card archive-folder-card">
          <div className="section-header">
            <div className="archive-folder-heading">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  if (selectedArchive) {
                    setSelectedArchiveKey(null);
                  } else {
                    setShowArchiveFolder(false);
                  }
                }}
              >
                &larr; {selectedArchive ? "Back to Folder" : "Back to Gallery"}
              </button>
              <h2>
                {selectedArchive
                  ? selectedArchive.title
                  : isViewingFriend
                  ? `${friendDisplayName}'s Archive`
                  : "Archived Outings"}
              </h2>
            </div>
            <span className="hint">
              {selectedArchive
                ? "View mode"
                : `${archivedOutings.length} archived`}
            </span>
          </div>

          {selectedArchive ? (
            <div className="history-detail">
              <div className="history-detail-head">
                <div className="hint">
                  Planned: {formatDisplayDate(selectedArchive.finalDate)}
                  {selectedArchive.finalTimeSlot
                    ? ` \u00b7 ${formatSlotLabel(selectedArchive.finalTimeSlot)}`
                    : ""}
                  {" \u00b7 "}
                  {selectedArchive.counts?.yes ?? 0} Yes /{" "}
                  {selectedArchive.counts?.cant ?? 0} Can&apos;t
                </div>
                {selectedArchive.source === "event" && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={async () => {
                      await onRestoreOuting(selectedArchive.id);
                      setSelectedArchiveKey(null);
                    }}
                  >
                    Restore to Gallery
                  </button>
                )}
              </div>

              {selectedArchive.imageUrl && (
                <div className="photo-frame">
                  <img
                    src={selectedArchive.imageUrl}
                    alt={selectedArchive.title}
                    className="history-photo"
                  />
                </div>
              )}

              <div className="table-wrap">
                <table className="guest-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Dates</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedArchive.rsvps || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="hint">
                          No guest responses recorded.
                        </td>
                      </tr>
                    ) : (
                      (selectedArchive.rsvps || []).map((r, idx) => (
                        <tr key={`${r.name}-${idx}`}>
                          <td className="cell-name">{r.name}</td>
                          <td>
                            <span
                              className={`status-pill ${
                                r.status === "yes" ? "pill-yes" : "pill-cant"
                              }`}
                            >
                              {r.status === "yes" ? "Yes" : "Can't"}
                            </span>
                          </td>
                          <td className="cell-list">
                            {r.status === "yes"
                              ? formatCompactDates(r.availableDates)
                              : "\u2014"}
                          </td>
                          <td className="cell-note">{r.note || "\u2014"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <form
                className="history-record-box"
                onSubmit={handleSaveArchiveRecord}
              >
                <div className="field">
                  <div className="field-row">
                    <label htmlFor="archive-actual-date">
                      When did the actual outing happen?
                    </label>
                    {selectedArchive.finalDate && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setActualDate(selectedArchive.finalDate)}
                      >
                        Use planned date
                      </button>
                    )}
                  </div>
                  <input
                    id="archive-actual-date"
                    type="date"
                    value={actualDate}
                    onChange={(e) => setActualDate(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="archive-outing-note">
                    Outing Note (mistakes, changes, or records)
                  </label>
                  <textarea
                    id="archive-outing-note"
                    className="history-textarea"
                    rows={3}
                    placeholder="e.g., Moved to Tuesday, someone was late, split bill issue..."
                    value={outingNote}
                    onChange={(e) => setOutingNote(e.target.value)}
                  />
                </div>

                {recordSavedMsg && <p className="form-saved">{recordSavedMsg}</p>}

                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                >
                  Save Record
                </button>
              </form>
            </div>
          ) : archivedOutings.length === 0 ? (
            <p className="empty-state">
              {isViewingFriend
                ? `${friendDisplayName}'s archive folder is empty.`
                : "Your archive folder is empty."}
            </p>
          ) : (
            <div className="archive-grid">
              {archivedOutings.map((item) => {
                const theme = getThemeById(item.themeId);
                return (
                  <button
                    key={item.archiveKey}
                    type="button"
                    className="gallery-card archive-tile"
                    style={{
                      "--card-accent": theme.swatch,
                      "--card-accent-soft": theme.vars["--accent-soft"],
                    }}
                    onClick={() => setSelectedArchiveKey(item.archiveKey)}
                  >
                    <div className="gallery-thumb">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.title} />
                      ) : (
                        <div className="gallery-thumb-empty">
                          <span>{(item.title || "O").slice(0, 1).toUpperCase()}</span>
                        </div>
                      )}
                    </div>
                    <div className="gallery-card-body">
                      <div className="gallery-card-title">
                        {item.title || "Untitled Outing"}
                      </div>
                      <div className="hint">
                        {item.actualDate
                          ? `Actual: ${formatDisplayDate(item.actualDate)}`
                          : `Planned: ${formatDisplayDate(item.finalDate)}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* === [GALLERY BLOCK 5: 2x6 ACTIVE OUTINGS GALLERY] START === */
        <>
          {activeOutings.length === 0 ? (
            <section className="card empty-outing-card">
              <h2 className="empty-outing-title">
                {isViewingFriend
                  ? `${friendDisplayName} has no active outings.`
                  : "There are no outings at the moment."}
              </h2>
              <p className="hint">
                {isViewingFriend
                  ? "Check their Archive Folder above or go back to Friends."
                  : isHost
                  ? "Click below to make a new outing, or check your Archive Folder."
                  : "Check back later when a new outing is posted!"}
              </p>
              {isHost && !isViewingFriend && (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleOpenCreate}
                >
                  + Make New Outing
                </button>
              )}
            </section>
          ) : (
            <section className="gallery-stage">
              <div
                ref={trackRef}
                className="gallery-track"
                onScroll={handleTrackScroll}
              >
                {pages.map((pageItems, pIdx) => (
                  <div key={`page-${pIdx}`} className="gallery-page">
                    {pageItems.map((outing) => {
                      const slug = getOutingSlug(outing);
                      const theme = getThemeById(outing.themeId);
                      return (
                        <button
                          key={outing.id}
                          type="button"
                          className="gallery-card"
                          style={{
                            "--card-accent": theme.swatch,
                            "--card-accent-soft": theme.vars["--accent-soft"],
                          }}
                          onClick={() => onOpenOuting(slug)}
                        >
                          <div className="gallery-thumb">
                            {outing.imageUrl ? (
                              <img
                                src={outing.imageUrl}
                                alt={outing.title || "Outing"}
                              />
                            ) : (
                              <div className="gallery-thumb-empty">
                                <span>
                                  {(outing.title || "O").slice(0, 1).toUpperCase()}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="gallery-card-body">
                            <div className="gallery-card-title-row">
                              <span className="gallery-theme-dot" />
                              <span className="gallery-card-title">
                                {outing.title || "Untitled Outing"}
                              </span>
                            </div>
                            <div className="gallery-card-meta">/{slug}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              {pages.length > 1 && (
                <div className="gallery-pager">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={pageIndex === 0}
                    onClick={() => scrollToPage(pageIndex - 1)}
                  >
                    &larr; Prev
                  </button>
                  <div className="gallery-dots">
                    {pages.map((_, i) => (
                      <button
                        key={`dot-${i}`}
                        type="button"
                        aria-label={`Page ${i + 1}`}
                        className={`gallery-dot ${
                          i === pageIndex ? "gallery-dot-active" : ""
                        }`}
                        onClick={() => scrollToPage(i)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={pageIndex >= pages.length - 1}
                    onClick={() => scrollToPage(pageIndex + 1)}
                  >
                    Next &rarr;
                  </button>
                </div>
              )}
            </section>
          )}
        </>
        /* === [GALLERY BLOCK 5: 2x6 ACTIVE OUTINGS GALLERY] END === */
      )}
      {/* === [GALLERY BLOCK 4: FRIENDS TAB OR ARCHIVE OR GALLERY] END === */}

      {/* === [GALLERY BLOCK 6: CREATE NEW OUTING MODAL] START === */}
      {isHost && showCreateModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="card modal-card modal-card-wide"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="modal-title">Make a New Outing</h2>
            <form
              className="host-form new-outing-form"
              onSubmit={handleCreateSubmit}
            >
              <div className="field">
                <label htmlFor="create-title">Outing Title</label>
                <input
                  id="create-title"
                  type="text"
                  placeholder="e.g., Let's go to KCT"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  maxLength={60}
                  autoFocus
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

              <div className="field">
                <div className="field-row">
                  <label>Color Theme</label>
                  <span className="hint">{getThemeById(newThemeId).name}</span>
                </div>
                <div className="theme-grid">
                  {THEMES.map((t) => {
                    const selected = t.id === newThemeId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={t.name}
                        aria-label={`Theme: ${t.name}`}
                        aria-pressed={selected}
                        onClick={() => setNewThemeId(t.id)}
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

              <div className="host-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy}
                >
                  Create Outing
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* === [GALLERY BLOCK 6: CREATE NEW OUTING MODAL] END === */}
    </main>
  );
}
