const mongoose = require('mongoose');
const { SEVERITIES, INCIDENT_STATUSES } = require('../config/constants');

const runbookStepProgressSchema = new mongoose.Schema(
  {
    stepId: { type: String, required: true },
    label: { type: String, required: true },
    completed: { type: Boolean, default: false },
    completedBy: { type: String, default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const postmortemSchema = new mongoose.Schema(
  {
    summary: { type: String, default: '' },
    rootCause: { type: String, default: '' },
    impact: { type: String, default: '' },
    actionItems: { type: [String], default: [] },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 4,
      maxlength: 140,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    severity: {
      type: String,
      required: true,
      enum: SEVERITIES,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: INCIDENT_STATUSES,
      default: 'OPEN',
      index: true,
    },
    commander: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slaTargetMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    slaDeadline: {
      type: Date,
      required: true,
      index: true,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    attachedRunbookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
    },
    attachedRunbookTitle: {
      type: String,
      default: null,
    },
    runbookChecklist: {
      type: [runbookStepProgressSchema],
      default: [],
    },
    postmortem: {
      type: postmortemSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);

