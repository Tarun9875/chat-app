import { useEffect, useState, useRef, useCallback } from "react";
import socket from "../socket";
import API from "../api";

import ChatHeader from "../components/ChatRoom/ChatHeader";
import MessageList from "../components/ChatRoom/MessageList";
import InputBar from "../components/ChatRoom/InputBar";

import GroupInfoPanel from "../components/Group/GroupInfoPanel";
import AddMemberPopup from "../components/Group/AddMemberPopup";
import UserProfilePopup from "../components/Group/UserProfilePopup";

/* ---------------- COLOR SYSTEM ---------------- */
const senderColors = {};
const palette = ["#53BDEB", "#49E0A2", "#FFB86C", "#FF6B6B", "#C792EA"];

function getSenderColor(id) {
  if (!senderColors[id]) {
    senderColors[id] =
      palette[Object.keys(senderColors).length % palette.length];
  }
  return senderColors[id];
}

export default function ChatRoom({
  groupId,
  groupName,
  isPrivate,
  activeUser,
}) {
  const user = JSON.parse(sessionStorage.getItem("user"));

  const [chat, setChat] = useState([]);
  const [message, setMessage] = useState("");
  const [menuOpenId, setMenuOpenId] = useState(null);

  const [groupInfo, setGroupInfo] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showGroupPanel, setShowGroupPanel] = useState(false);
  const [showAddPopup, setShowAddPopup] = useState(false);

  const bottomRef = useRef(null);
  const currentRoomRef = useRef(null); // 🔒 prevents loop

  /* ---------------- FORMAT DATE ---------------- */
  const formatDate = useCallback((ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";

    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }, []);

  /* ---------------- LOAD GROUP INFO ---------------- */
  useEffect(() => {
    if (isPrivate || !groupId) {
      setGroupInfo(null);
      return;
    }

    API.get(`/group/${groupId}`)
      .then((res) => setGroupInfo(res.data))
      .catch((err) => console.error("Group info error:", err));
  }, [groupId, isPrivate]);

  /* ---------------- JOIN ROOM (NO LOOP) ---------------- */
  useEffect(() => {
    if (!user || !groupId) return;

    const newRoom = isPrivate
      ? [user._id, groupId].sort().join("_")
      : groupId;

    // ⛔ already in this room
    if (currentRoomRef.current === newRoom) return;

    // 🚪 leave old room
    if (currentRoomRef.current) {
      socket.emit("leaveRoom", currentRoomRef.current);
    }

    // 👥 join new room
    socket.emit("joinRoom", newRoom);
    currentRoomRef.current = newRoom;

    // load history
    const loadHistory = async () => {
      try {
        const url = isPrivate
          ? `/messages/private/${user._id}/${groupId}`
          : `/messages/${groupId}`;
        const res = await API.get(url);
        setChat(res.data || []);
      } catch (err) {
        console.error("Message load error:", err);
      }
    };

    loadHistory();
  }, [groupId, isPrivate, user?._id]);

  /* ---------------- SOCKET LISTENER (ONCE) ---------------- */
  useEffect(() => {
    const onReceive = (msg) => {
      const msgRoom = msg.isPrivate
        ? [msg.senderId, msg.toUserId].sort().join("_")
        : msg.groupId;

      if (msgRoom === currentRoomRef.current) {
        setChat((prev) => [...prev, msg]);
      }
    };

    socket.on("receiveMessage", onReceive);
    return () => socket.off("receiveMessage", onReceive);
  }, []);

  /* ---------------- AUTO SCROLL ---------------- */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  /* ---------------- SEND MESSAGE ---------------- */
  const sendMsg = () => {
    if (!message.trim()) return;

    socket.emit("sendMessage", {
      room: currentRoomRef.current,
      groupId,
      isPrivate,
      senderId: user._id,
      senderName: user.name,
      senderAvatar: user.photo || "",
      toUserId: isPrivate ? groupId : null,
      message: message.trim(),
    });

    setMessage("");
  };

  /* ---------------- DELETE MESSAGE ---------------- */
  const handleDeleteMessage = async (messageId) => {
    try {
      await API.delete(`/messages/${messageId}`);
      setChat((prev) => prev.filter((m) => m._id !== messageId));
      setMenuOpenId(null);
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  /* ---------------- COPY MESSAGE ---------------- */
  const handleCopyMessage = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setMenuOpenId(null);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  /* ---------------- HEADER DATA ---------------- */
  const headerTitle = isPrivate ? activeUser?.name : groupName;
  const headerAvatar = isPrivate ? activeUser?.photo : groupInfo?.avatar;
  const headerSubtitle = isPrivate
    ? activeUser?.status || "Online"
    : `${groupInfo?.members?.length || 1} members`;

  /* ---------------- RENDER ---------------- */
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <ChatHeader
        title={headerTitle}
        subtitle={headerSubtitle}
        avatar={headerAvatar}
        isPrivate={isPrivate}
        onAvatarClick={() => setShowGroupPanel(true)}
      />

      <MessageList
        chat={chat}
        user={user}
        getSenderColor={getSenderColor}
        menuOpenId={menuOpenId}
        setMenuOpenId={setMenuOpenId}
        formatDate={formatDate}
        bottomRef={bottomRef}
        onAvatarClick={setSelectedUser}
        onDelete={handleDeleteMessage}
        onCopy={handleCopyMessage}
      />

      <InputBar
        message={message}
        setMessage={setMessage}
        sendMsg={sendMsg}
      />

      {!isPrivate && groupInfo && (
        <GroupInfoPanel
          visible={showGroupPanel}
          group={groupInfo}
          currentUserId={user._id}
          onAddClick={() => setShowAddPopup(true)}
          onClose={() => setShowGroupPanel(false)}
          onMemberClick={setSelectedUser}
        />
      )}

      {showAddPopup && groupInfo && (
        <AddMemberPopup
          groupId={groupInfo._id}
          existingMembers={(groupInfo.members || []).map((m) =>
            typeof m === "string" ? m : m._id
          )}
          onClose={() => setShowAddPopup(false)}
        />
      )}

      {selectedUser && (
        <UserProfilePopup
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
}
