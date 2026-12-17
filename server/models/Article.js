const mongoose = require("mongoose");

const ArticleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: function () {
        return this.status !== "draft";
      },
      default: "",
      trim: true,
    },
    subtitle: {
      type: String,
      default: "",
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    language: {
      type: String,
      enum: ["hi", "en"],
      default: "hi",
      index: true,
    },
    content: {
      type: String,
      required: function () {
        return this.status !== "draft";
      },
      default: "",
    },
    excerpt: {
      type: String,
      default: "",
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    locationDetails: {
      country: {
        type: String,
        default: "India",
        trim: true,
      },
      state: {
        type: String,
        default: "",
        trim: true,
      },
      city: {
        type: String,
        default: "",
        trim: true,
      },
      pincode: {
        type: String,
        default: "",
        trim: true,
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: function () {
        return this.status !== "draft";
      },
      default: null,
      index: true,
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tag",
      },
    ],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    featuredImage: {
      url: {
        type: String,
        default: "",
      },
      caption: {
        type: String,
        default: "",
      },
      alt: {
        type: String,
        default: "",
      },
    },
    galleryImages: [
      {
        url: { type: String, default: "" },
        caption: { type: String, default: "" },
        alt: { type: String, default: "" },
      },
    ],
    galleryVideos: [
      {
        url: { type: String, default: "" },
        title: { type: String, default: "" },
        caption: { type: String, default: "" },
      },
    ],
    status: {
      type: String,
      enum: ["draft", "pending", "published", "scheduled"],
      default: "draft",
      index: true,
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },
    isBreaking: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isTrending: {
      type: Boolean,
      default: false,
      index: true,
    },
    isTopStory: {
      type: Boolean,
      default: false,
      index: true,
    },
    viewCount: {
      type: Number,
      default: 0,
      index: true,
    },
    likesCount: {
      type: Number,
      default: 0,
      index: true,
    },
    readingTime: {
      type: Number,
      default: 2, // estimated minutes
    },
    seo: {
      metaTitle: { type: String, default: "" },
      metaDescription: { type: String, default: "" },
      canonicalUrl: { type: String, default: "" },
      keywords: [{ type: String }],
    },
    socialShares: {
      whatsapp: { type: Boolean, default: false },
      facebook: { type: Boolean, default: false },
      twitter: { type: Boolean, default: false },
      instagram: { type: Boolean, default: false },
      telegram: { type: Boolean, default: false },
      sharedAt: { type: Date, default: null },
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Compound indexes
ArticleSchema.index({ status: 1, isDeleted: 1, publishedAt: -1 });
ArticleSchema.index({ category: 1, status: 1, publishedAt: -1 });
ArticleSchema.index({ title: "text", subtitle: "text", content: "text" });

module.exports = mongoose.models.Article || mongoose.model("Article", ArticleSchema);
