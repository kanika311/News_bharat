const mongoose = require("mongoose");

const MediaChunkSchema = new mongoose.Schema({
  uploadId: {
    type: String,
    required: true,
    index: true,
  },
  chunkIndex: {
    type: Number,
    required: true,
  },
  data: {
    type: Buffer,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 3600, // Auto-cleanup orphaned chunks after 1 hour
  },
});

MediaChunkSchema.index({ uploadId: 1, chunkIndex: 1 }, { unique: true });

module.exports = mongoose.models.MediaChunk || mongoose.model("MediaChunk", MediaChunkSchema);
