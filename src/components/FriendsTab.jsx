// === [FRIENDS BLOCK 1: IMPORTS AND STATE] START ===
import React, { useState } from "react";
import { GUEST_MAKERS, getAccountDisplayName } from "../utils/accounts";

export default function FriendsTab({
  nicknames,
  makerStats,
  busy,
  onSaveNickname,
  onOpenFriendGallery,
}) {
  const [editingMakerId, setEditingMakerId] = useState(null);
  const [draftNickname, setDraftNickname] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const startRename = (maker) => {
    setEditingMakerId(maker.id);
    setDraftNickname(nicknames?.[maker.id] || "");
  };

  const cancelRename = () => {
    setEditingMakerId(null);
    setDraftNickname("");
  };

  const handleSave = async (e, makerId) => {
    e.preventDefault();
    const ok = await onSaveNickname(makerId, draftNickname.trim());
    if (ok) {
      setEditingMakerId(null);
      setDraftNickname("");
    }
  };

  const handleCopyPassword = async (maker) => {
    try {
      await navigator.clipboard.writeText(maker.password);
      setCopiedId(maker.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {}
  };
// === [FRIENDS BLOCK 1: IMPORTS AND STATE] END ===

  return (
    /* === [FRIENDS BLOCK 2: DISCORD FRIENDS LIST RENDER] START === */
    <section className="card friends-card">
      <div className="section-header friends-header">
        <div>
          <h2>Friends</h2>
          <p className="hint friends-sub">
            Only you (Admin) can see this tab. Each friend only sees their own outings.
          </p>
        </div>
        <span className="badge badge-auto">{GUEST_MAKERS.length} Hosts</span>
      </div>

      <div className="friends-list">
        {GUEST_MAKERS.map((maker) => {
          const displayName = getAccountDisplayName(maker.id, nicknames);
          const hasCustomName = Boolean(String(nicknames?.[maker.id] || "").trim());
          const stats = makerStats?.[maker.id] || {
            activeCount: 0,
            archivedCount: 0,
            latestTitle: "",
          };
          const isOnline = stats.activeCount > 0;
          const isEditing = editingMakerId === maker.id;
          const initial = displayName.slice(0, 1).toUpperCase();

          return (
            <div key={maker.id} className="friend-row">
              <div
                className="friend-main"
                onClick={() => {
                  if (!isEditing) onOpenFriendGallery(maker.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (!isEditing && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onOpenFriendGallery(maker.id);
                  }
                }}
              >
                <div
                  className="friend-avatar"
                  style={{ backgroundColor: maker.avatarColor }}
                >
                  <span>{initial}</span>
                  <span
                    className={`friend-status-dot ${
                      isOnline ? "friend-dot-online" : "friend-dot-idle"
                    }`}
                    title={isOnline ? "Has active outings" : "No active outings"}
                  />
                </div>

                <div className="friend-info">
                  <div className="friend-name-line">
                    <span className="friend-name">{displayName}</span>
                    {hasCustomName && (
                      <span className="friend-slot-tag">{maker.defaultName}</span>
                    )}
                  </div>
                  <div className="friend-meta">
                    {stats.activeCount} active
                    {" \u00b7 "}
                    {stats.archivedCount} archived
                    {stats.latestTitle ? ` \u00b7 Latest: ${stats.latestTitle}` : ""}
                  </div>
                  <div className="friend-pass-line">
                    <span className="friend-pass-label">
                      Password: <code>{maker.password}</code>
                    </span>
                    <button
                      type="button"
                      className="friend-copy-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyPassword(maker);
                      }}
                    >
                      {copiedId === maker.id ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>

              {isEditing ? (
                <form
                  className="friend-rename-form"
                  onSubmit={(e) => handleSave(e, maker.id)}
                >
                  <input
                    type="text"
                    placeholder={`Nickname for ${maker.defaultName}`}
                    value={draftNickname}
                    onChange={(e) => setDraftNickname(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") cancelRename();
                    }}
                    maxLength={32}
                    autoFocus
                  />
                  <div className="friend-rename-actions">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={cancelRename}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="friend-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => startRename(maker)}
                    disabled={busy}
                  >
                    {hasCustomName ? "Edit Nickname" : "Add Nickname"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenFriendGallery(maker.id)}
                  >
                    View Outings &rarr;
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
    /* === [FRIENDS BLOCK 2: DISCORD FRIENDS LIST RENDER] END === */
  );
}
