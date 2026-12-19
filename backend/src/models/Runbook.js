const mongoose = require('mongoose');
const { SEVERITIES } = require('../config/constants');

const runbookStepSchema = new mongoose.Schema(
  {
    stepId: { type: String, required: true },
    label: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    recommendedSeverity: {
      type: String,
      enum: SEVERITIES,
      default: 'SEV2',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    steps: {
      type: [runbookStepSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'A runbook must contain at least one checklist step.',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Runbook', runbookSchema);

