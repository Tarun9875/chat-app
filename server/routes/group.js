// server/routes/group.js
import express from "express";
import mongoose from "mongoose";
import Group from "../models/Group.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

const router = express.Router();

/* ---------------- CREATE GROUP (owner becomes first member) ---------------- */
router.post("/create", async (req, res) => {
  try {
    const userId = req.user._id; // this is an ObjectId
    const { name, avatar } = req.body;
    if (!name) return res.status(400).json({ message: "Name required" });

    const owner = await User.findById(userId).lean();

    const group = await Group.create({
      name,
      ownerId: userId,
      ownerName: owner ? owner.name : "",
      avatar: avatar || "",
      members: [userId],
      isPrivate: false,
    });

    // Emit to clients to refresh groups
    const io = req.app.get("io");
    if (io) io.emit("groups-updated");

    res.json({ message: "Group created", group });
  } catch (err) {
    console.error("create group error:", err);
    res.status(500).json({ message: "Failed to create group" });
  }
});

/* ---------------- GET GROUPS THAT THE USER BELONGS TO (with last msg) ---------------- */
router.get("/with-last", async (req, res) => {
  try {
    const userId = req.user._id;

    // fetch groups where members includes this user
    const groups = await Group.find({ members: userId }).lean();

    const withLast = await Promise.all(
      groups.map(async (g) => {
        const last = await Message.findOne({
          groupId: g._id.toString(),
          isPrivate: false,
        })
          .sort({ timestamp: -1 })
          .lean();

        return {
          ...g,
          lastMessage: last
            ? {
                message: last.message,
                senderName: last.senderName,
                senderPhoto: last.senderPhoto,
                timestamp: last.timestamp,
              }
            : null,
        };
      })
    );

    res.json(withLast);
  } catch (err) {
    console.error("with-last error:", err);
    res.status(500).json({ message: "Failed to load groups" });
  }
});

/* ---------------- GET GROUP DETAILS (members as user objects) ---------------- */
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid group id" });

    const g = await Group.findById(id).lean();
    if (!g) return res.status(404).json({ message: "Group not found" });

    const requester = req.user._id.toString();
    const membersIds = (g.members || []).map((m) => m.toString());
    if (!membersIds.includes(requester) && g.ownerId.toString() !== requester) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // load member user details
    const members = await User.find(
      { _id: { $in: g.members } },
      "name photo status"
    ).lean();

    res.json({
      ...g,
      membersInfo: members,
    });
  } catch (err) {
    console.error("get group error:", err);
    res.status(500).json({ message: "Failed to load group" });
  }
});

/* ---------------- ADD MEMBER (owner-only) ---------------- */
router.post("/:id/add-member", async (req, res) => {
  try {
    const id = req.params.id;
    const { memberId } = req.body;
    if (!memberId) return res.status(400).json({ message: "memberId required" });
    if (!mongoose.Types.ObjectId.isValid(memberId))
      return res.status(400).json({ message: "Invalid memberId" });

    const g = await Group.findById(id);
    if (!g) return res.status(404).json({ message: "Group not found" });

    const requester = req.user._id.toString();
    if (g.ownerId.toString() !== requester) {
      return res.status(403).json({ message: "Only owner can add members" });
    }

    // prevent duplicates
    const memberExists = g.members.some((m) => m.toString() === memberId);
    if (!memberExists) {
      g.members.push(mongoose.Types.ObjectId(memberId));
      await g.save();
    }

    // return updated group with member info
    const membersInfo = await User.find({ _id: { $in: g.members } }, "name photo status").lean();

    // Emit to clients so they can refresh their groups
    const io = req.app.get("io");
    if (io) io.emit("groups-updated");

    res.json({
      message: "Member added",
      group: { ...g.toObject(), membersInfo },
    });
  } catch (err) {
    console.error("add member error:", err);
    res.status(500).json({ message: "Failed to add member" });
  }
});

export default router;
