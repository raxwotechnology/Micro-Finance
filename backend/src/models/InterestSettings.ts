import mongoose, { Schema, Document, Model } from "mongoose";

export interface IInterestSettings extends Document {
  interestType: "flat" | "reducing";
  normalInterestRate: number;
  calculationBasis: "daily" | "monthly" | "loan_period";
  // Late Interest Settings
  lateInterestEnabled: boolean;
  gracePeriodDays: number;
  lateInterestCalculationType: "daily" | "weekly" | "monthly" | "one_time";
  lateInterestRate: number;
  lateInterestRateType: "percentage" | "fixed";
  lateInterestCalculationBase: "overdue_installment" | "outstanding_balance";
  maxLateInterestAmount: number;
  compoundingMethod: "simple" | "compound";
  // Legacy fields for backward compatibility
  latePaymentInterestRate: number;
  arrearsInterestRate: number;
  penaltyMethod: "fixed" | "percentage";
  penaltyValue: number;
  arrearsStartAfterDays: number;
  lateInterestFrequency: "daily" | "per_missed_installment";
  maxPenaltyAmount: number;
  // Document charge defaults for new loans
  documentChargeEnabled?: boolean;
  documentChargePercent?: number;
  // General Settings
  dailyCollectionEnabled?: boolean;
  partialPaymentsEnabled?: boolean;
  advancePaymentsEnabled?: boolean;
  allowMultipleActiveLoans?: boolean;
  guarantorRequired?: boolean;
  updatedAt: Date;
}

const InterestSettingsSchema = new Schema<IInterestSettings>(
  {
    interestType: { type: String, enum: ["flat", "reducing"], default: "flat" },
    normalInterestRate: { type: Number, default: 0.5 },
    calculationBasis: {
      type: String,
      enum: ["daily", "monthly", "loan_period"],
      default: "daily",
    },
    // Late Interest Settings
    lateInterestEnabled: { type: Boolean, default: true },
    gracePeriodDays: { type: Number, default: 0 },
    lateInterestCalculationType: {
      type: String,
      enum: ["daily", "weekly", "monthly", "one_time"],
      default: "daily",
    },
    lateInterestRate: { type: Number, default: 2 },
    lateInterestRateType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
    },
    lateInterestCalculationBase: {
      type: String,
      enum: ["overdue_installment", "outstanding_balance"],
      default: "overdue_installment",
    },
    maxLateInterestAmount: { type: Number, default: 5000 },
    compoundingMethod: {
      type: String,
      enum: ["simple", "compound"],
      default: "simple",
    },
    // Legacy fields for backward compatibility
    latePaymentInterestRate: { type: Number, default: 2 },
    arrearsInterestRate: { type: Number, default: 2 },
    penaltyMethod: {
      type: String,
      enum: ["fixed", "percentage"],
      default: "percentage",
    },
    penaltyValue: { type: Number, default: 2 },
    arrearsStartAfterDays: { type: Number, default: 1 },
    lateInterestFrequency: {
      type: String,
      enum: ["daily", "per_missed_installment"],
      default: "daily",
    },
    maxPenaltyAmount: { type: Number, default: 5000 },
    // Document charge defaults for new loans
    documentChargeEnabled: { type: Boolean, default: true },
    documentChargePercent: { type: Number, default: 1 },
    // General Settings
    dailyCollectionEnabled: { type: Boolean, default: true },
    partialPaymentsEnabled: { type: Boolean, default: true },
    advancePaymentsEnabled: { type: Boolean, default: true },
    allowMultipleActiveLoans: { type: Boolean, default: true },
    guarantorRequired: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const InterestSettings: Model<IInterestSettings> =
  mongoose.models.InterestSettings ||
  mongoose.model<IInterestSettings>("InterestSettings", InterestSettingsSchema);
