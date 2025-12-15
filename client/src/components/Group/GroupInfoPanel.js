// client/src/components/Group/GroupInfoPanel.js
import React from "react";

export default function GroupInfoPanel({
  visible,
  group,
  currentUserId,
  onAddClick,
  onClose,
  onMemberClick,
}) {
  if (!group) return null;

  const members =
    group.membersInfo ||
    (group.members || []).map((m) =>
      typeof m === "object" ? m : { _id: m, name: "Unknown User", photo: "" }
    );

  const isOwner = group.ownerId?.toString() === currentUserId;

  return (
    <>
      {/* Overlay */}
      {visible && <div style={styles.overlay} onClick={onClose}></div>}

      {/* Right Slide Panel */}
      <div
        style={{
          ...styles.panel,
          right: visible ? 0 : "-420px",
        }}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <img
              src={group.avatar || "/default-group.png"}
              alt="group"
              style={styles.groupAvatar}
            />
            <div>
              <div style={styles.groupName}>{group.name}</div>
              <div style={styles.groupMembersCount}>
                {members.length} members
              </div>
            </div>
          </div>

          <button onClick={onClose} style={styles.closeBtn}>
            ✖
          </button>
        </div>

        {/* Owner Section */}
        <div style={styles.section}>
          <small style={styles.label}>Group Owner</small>

          <div style={styles.memberRow}>
            <img
              src={group.ownerPhoto || "/default-avatar.png"}
              style={styles.memberAvatarSmall}
            />
            <div>
              <div style={styles.memberName}>{group.ownerName || "Owner"}</div>
              <div style={styles.memberStatus}>Admin</div>
            </div>
          </div>
        </div>

        {/* Members Section */}
        <div style={styles.section}>
          <div style={styles.memberHeader}>
            <small style={styles.label}>Members</small>
            {isOwner && (
              <button style={styles.addBtn} onClick={onAddClick}>
                + Add
              </button>
            )}
          </div>

          <div style={{ marginTop: 12 }}>
            {members.map((m) => (
              <div
                key={m._id}
                style={styles.memberRow}
                onClick={() => onMemberClick(m)}
              >
                <img
                  src={m.photo || m.avatar || "/default-avatar.png"}
                  style={styles.memberAvatar}
                />
                <div style={{ flex: 1 }}>
                  <div style={styles.memberName}>
                    {m._id === currentUserId ? "You" : m.name}
                  </div>
                  <div style={styles.memberStatus}>{m.status || ""}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ==================== STYLES ==================== */
const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    background: "rgba(0,0,0,0.35)",
    zIndex: 998,
  },

  panel: {
    position: "fixed",
    top: 0,
    right: "-420px",
    height: "100vh",
    width: 380,
    background: "#111B21",
    color: "#E9EDEF",
    zIndex: 999,
    boxShadow: "-3px 0 12px rgba(0,0,0,0.4)",
    transition: "right 0.35s ease",
    overflowY: "auto",
    paddingBottom: 20,
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottom: "1px solid #2A3942",
  },

  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },

  closeBtn: {
    background: "none",
    border: "none",
    color: "#fff",
    cursor: "pointer",
    fontSize: 20,
  },

  groupAvatar: {
    width: 65,
    height: 65,
    borderRadius: 50,
    objectFit: "cover",
  },

  groupName: {
    fontSize: 18,
    fontWeight: 600,
  },

  groupMembersCount: {
    fontSize: 13,
    color: "#8696A0",
  },

  section: {
    padding: "16px",
    borderBottom: "1px solid #2A3942",
  },

  label: {
    fontSize: 12,
    color: "#8696A0",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  memberHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  addBtn: {
    background: "#00A884",
    color: "#05211A",
    border: "none",
    padding: "6px 12px",
    borderRadius: 8,
    fontWeight: 700,
    cursor: "pointer",
  },

  memberRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "10px 2px",
    cursor: "pointer",
    borderRadius: 6,
    transition: "0.2s",
  },

  memberRowHover: {
    background: "#202C33",
  },

  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    objectFit: "cover",
  },

  memberAvatarSmall: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    objectFit: "cover",
  },

  memberName: {
    fontSize: 15,
    fontWeight: 600,
  },

  memberStatus: {
    fontSize: 12,
    color: "#8696A0",
  },
};
