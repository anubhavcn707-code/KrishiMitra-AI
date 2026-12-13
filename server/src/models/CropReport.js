import mongoose from 'mongoose';

const transcriptEntrySchema = new mongoose.Schema(
  {
    speaker: {
      type: String,
      enum: ['farmer', 'assistant'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      default: 'en-IN',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const cropReportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    crop: {
      type: String,
      default: null,
      trim: true,
    },
    sowingDate: {
      type: String,
      default: null,
      trim: true,
    },
    growthStage: {
      type: String,
      default: null,
      trim: true,
    },
    symptoms: {
      type: [String],
      default: [],
    },
    affectedArea: {
      type: String,
      default: null,
      trim: true,
    },
    duration: {
      type: String,
      default: null,
      trim: true,
    },
    language: {
      type: String,
      default: 'hi-IN',
      trim: true,
    },
    riskLevel: {
      type: String,
      enum: ['NORMAL', 'HIGH'],
      default: 'NORMAL',
      index: true,
    },
    escalationRequired: {
      type: Boolean,
      default: false,
      index: true,
    },
    escalationReason: {
      type: String,
      default: null,
    },
    escalationRuleId: {
      type: String,
      default: null,
    },
    escalationGuideline: {
      type: String,
      default: null,
    },
    escalationTimestamp: {
      type: Date,
      default: null,
    },
    confirmationStatus: {
      type: String,
      enum: ['DRAFT', 'AWAITING_CONFIRMATION', 'CONFIRMED'],
      default: 'CONFIRMED',
    },
    farmerName: {
      type: String,
      default: 'Anonymous Farmer',
      trim: true,
    },
    village: {
      type: String,
      default: null,
      trim: true,
    },
    district: {
      type: String,
      default: null,
      trim: true,
    },
    state: {
      type: String,
      default: 'Odisha',
      trim: true,
    },
    transcriptHistory: {
      type: [transcriptEntrySchema],
      default: [],
    },
    isSynthetic: {
      type: Boolean,
      default: false,
    },
    prototypeNotice: {
      type: String,
      default: 'PROTOTYPE_SUBMISSION: Recorded in KrishiMitra AI prototype database; farmer must directly contact local Agriculture Officer on high priority.',
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

export const CropReport = mongoose.model('CropReport', cropReportSchema);
