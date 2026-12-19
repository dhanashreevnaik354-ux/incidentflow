const mongoose = require('mongoose');
const { EVENT_TYPES } = require('../config/constants');

const timelineEventSchema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: EVENT_TYPES,
    },
    author: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

timelineEventSchema.index({ incidentId: 1, createdAt: 1 });

module.exports = mongoose.model('TimelineEvent', timelineEventSchema);

