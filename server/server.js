import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { createServer } from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/group.js";
import messageRoutes from "./routes/messages.js";
import userRoutes from "./routes/user.js";

import Message from "./models/Message.js";
import User from "./models/User.js";
import auth from "./middleware/auth.js";

/* ---------------------------- APP SETUP ---------------------------- */
const app = express();
app.use(cors());
app.use(express.json());

/* ---------------------------- MONGO ---------------------------- */
mongoose
  .connect("mongodb://localhost:27017/chatapp")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ Mongo Error:", err));

/* ---------------------------- ROUTES ---------------------------- */
app.use("/auth", authRoutes);
app.use("/group", auth, groupRoutes);
app.use("/messages", auth, messageRoutes);
app.use("/user", auth, userRoutes);

/* ---------------------------- SOCKET SETUP ---------------------------- */
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    credentials: true,
  },
});

app.set("io", io);

/* ---------------------------- HELPERS ---------------------------- */
const onlineUsers = new Map(); // userId -> socketId
const makeRoom = (a, b) => [a, b].sort().join("_");

const logTime = () =>
  new Date().toLocaleString("en-IN", { hour12: false });

/* ---------------------------- SOCKET LOGIC ---------------------------- */
io.on("connection", (socket) => {
  console.log("\n⚡ SOCKET CONNECTED:", socket.id);

  /* ---------- USER ONLINE ---------- */
  socket.on("user-online", (userId) => {
    onlineUsers.set(userId, socket.id);

    console.log("\n🟢 USER ONLINE");
    console.log("   User ID:", userId);
    console.log("   Total Online:", onlineUsers.size);

    io.emit("online-users", Array.from(onlineUsers.keys()));
  });

  /* ---------- JOIN ROOM (SAFE) ---------- */
  socket.on("joinRoom", (room) => {
    if (socket.rooms.has(room)) {
      console.log("⚠️ Already in room:", room);
      return;
    }

    socket.join(room);

    console.log("\n👥 JOIN ROOM");
    console.log("   Room:", room);
    console.log("   Socket:", socket.id);
  });

  /* ---------- LEAVE ROOM (SAFE) ---------- */
  socket.on("leaveRoom", (room) => {
    if (!socket.rooms.has(room)) return;

    socket.leave(room);

    console.log("\n🚪 LEAVE ROOM");
    console.log("   Room:", room);
    console.log("   Socket:", socket.id);
  });

  /* ---------- SEND MESSAGE ---------- */
  socket.on("sendMessage", async (data) => {
    try {
      const {
        isPrivate,
        senderId,
        senderName,
        message,
        groupId,
        toUserId,
      } = data;

      const sender = await User.findById(senderId);

      /* ----- PRIVATE CHAT ----- */
      if (isPrivate) {
        const privateRoom = makeRoom(senderId, toUserId);

        const saved = await Message.create({
          privateRoom,
          isPrivate: true,
          senderId,
          senderName,
          senderPhoto: sender?.photo || "",
          toUserId,
          message,
          timestamp: Date.now(),
        });

        console.log("\n💬 PRIVATE MESSAGE");
        console.log("   From:", senderName, `(${senderId})`);
        console.log("   To:", toUserId);
        console.log("   Room:", privateRoom);
        console.log("   Message:", message);
        console.log("   Message ID:", saved._id);
        console.log("   Time:", logTime());

        io.to(privateRoom).emit("receiveMessage", saved);
        return;
      }

      /* ----- GROUP CHAT ----- */
      const saved = await Message.create({
        groupId,
        isPrivate: false,
        senderId,
        senderName,
        senderPhoto: sender?.photo || "",
        message,
        timestamp: Date.now(),
      });

      console.log("\n👥 GROUP MESSAGE");
      console.log("   Group ID:", groupId);
      console.log("   From:", senderName, `(${senderId})`);
      console.log("   Message:", message);
      console.log("   Message ID:", saved._id);
      console.log("   Time:", logTime());

      io.to(groupId).emit("receiveMessage", saved);
    } catch (err) {
      console.error("❌ sendMessage error:", err);
    }
  });

  /* ---------- DISCONNECT ---------- */
  socket.on("disconnect", () => {
    let disconnectedUser = null;

    for (let [uid, sid] of onlineUsers.entries()) {
      if (sid === socket.id) {
        disconnectedUser = uid;
        onlineUsers.delete(uid);
      }
    }

    console.log("\n🔴 USER OFFLINE");
    console.log("   User ID:", disconnectedUser);
    console.log("   Total Online:", onlineUsers.size);

    io.emit("online-users", Array.from(onlineUsers.keys()));
  });
});

/* ---------------------------- START SERVER ---------------------------- */
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`\n🚀 Server running at http://localhost:${PORT}`)
);
