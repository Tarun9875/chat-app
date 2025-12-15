// server/models/Group.js
import mongoose from "mongoose";

const { Schema } = mongoose;

const groupSchema = new Schema({
  name: { type: String, required: true },
  ownerId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
  ownerName: { type: String },
  avatar: { type: String, default: "" },
  members: [{ type: Schema.Types.ObjectId, ref: "User" }], // ObjectId array
  isPrivate: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Group", groupSchema);
