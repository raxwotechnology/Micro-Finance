import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRepaymentSchedule extends Document {
  loanId: mongoose.Types.ObjectId;
  installmentNumber: number;
  dueDate: Date;
  amount: number;
  paidAmount: number;
  status: "pending" | "paid" | "partial" | "missed";
  // Late Interest Tracking
  overdueDays: number;
  lateInterestAmount: number;
  lateInterestPaid: number;
  lateInterestWaived?: number;
  lastLateInterestCalculatedDate?: Date;
  gracePeriodApplied: boolean;
  totalOutstanding: number;
  createdAt: Date;
  updatedAt: Date;
}

const RepaymentScheduleSchema = new Schema<IRepaymentSchedule>(
  {
    loanId: { type: Schema.Types.ObjectId, ref: "Loan", required: true },
    installmentNumber: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    amount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "paid", "partial", "missed"],
      default: "pending",
    },
    // Late Interest Tracking
    overdueDays: { type: Number, default: 0 },
    lateInterestAmount: { type: Number, default: 0 },
    lateInterestPaid: { type: Number, default: 0 },
    lateInterestWaived: { type: Number, default: 0 },
    lastLateInterestCalculatedDate: { type: Date },
    gracePeriodApplied: { type: Boolean, default: false },
    totalOutstanding: { type: Number, default: 0 },
  },
  { timestamps: true }
);

RepaymentScheduleSchema.index({ loanId: 1, installmentNumber: 1 });
RepaymentScheduleSchema.index({ dueDate: 1 });

export const RepaymentSchedule: Model<IRepaymentSchedule> =
  mongoose.models.RepaymentSchedule ||
  mongoose.model<IRepaymentSchedule>(
    "RepaymentSchedule",
    RepaymentScheduleSchema
  );
