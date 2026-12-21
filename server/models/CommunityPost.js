const mongoose = require("mongoose");

const CommunityCommentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
    time: { type: String, default: "अभी-अभी" },
  },
  { timestamps: true }
);

const CommunityPostSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: { type: String, required: true, trim: true },
    district: { type: String, default: "भारत", trim: true },
    roleLabel: { type: String, default: "नागरिक पत्रकार", trim: true },
    content: { type: String, required: true, trim: true },
    image: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    likesCount: { type: Number, default: 0 },
    likedBy: [{ type: String }],
    comments: [CommunityCommentSchema],
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.CommunityPost || mongoose.model("CommunityPost", CommunityPostSchema);
