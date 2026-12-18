const mongoose = require("mongoose");

const AdSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slot: {
      type: String,
      enum: ["header", "sidebar", "left_sidebar", "center_feed", "full_width", "in_article", "footer", "popup"],
      required: true,
      index: true,
    },
    slots: [
      {
        type: String,
        enum: ["header", "sidebar", "left_sidebar", "center_feed", "full_width", "in_article", "footer", "popup"],
      },
    ],
    type: {
      type: String,
      enum: ["image", "script"],
      default: "image",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    targetUrl: {
      type: String,
      default: "",
    },
    scriptCode: {
      type: String,
      default: "",
    },
    customHeight: {
      type: String,
      default: "",
    },
    customWidth: {
      type: String,
      default: "",
    },
    objectFit: {
      type: String,
      enum: ["cover", "contain"],
      default: "cover",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    popupTrigger: {
      type: String,
      enum: ["on_load", "after_delay", "on_page_change"],
      default: "on_load",
    },
    popupDelaySeconds: {
      type: Number,
      default: 5,
      min: 0,
    },
    popupPriority: {
      type: Number,
      default: 1,
      min: 1,
    },
    popupFrequency: {
      type: String,
      enum: ["once_per_session", "every_time", "once_per_day"],
      default: "once_per_session",
    },
    popupTagline: {
      type: String,
      default: "",
      trim: true,
    },
    impressions: {
      type: Number,
      default: 0,
    },
    clicks: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Ad || mongoose.model("Ad", AdSchema);
