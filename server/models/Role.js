const mongoose = require("mongoose");

const RoleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    nameHi: {
      type: String,
      default: "",
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    privileges: [
      {
        type: String,
        trim: true,
      },
    ],
    isStaff: {
      type: Boolean,
      default: true,
    },
    color: {
      type: String,
      enum: ["indigo", "purple", "blue", "emerald", "amber", "rose", "red", "slate"],
      default: "indigo",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Role || mongoose.model("Role", RoleSchema);
