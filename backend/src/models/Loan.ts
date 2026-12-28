import mongoose, { Schema, Document, Model } from "mongoose";

export type LoanStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "active"
  | "overdue"
  | "completed"
  | "settled"
  | "cancelled";

export interface ILoan extends Document {
  loanId: string;
  customerId: mongoose.Types.ObjectId;
  loanProductId?: mongoose.Types.ObjectId;
  assignedEmployeeId?: mongoose.Types.ObjectId;
  principalAmount: number;
  approvedAmount?: number;
  approvedBy?: string;
  approvedAt?: Date;
  approvalNotes?: string;
  durationDays: number;
  dailyInterestRate: number;
  monthlyInterestRate: number;
  arrearsInterestRate: number;
  documentChargePercent: number;
  totalInterestAmount: number;
  dailyInstallment: number;
  totalPayable: number;
  remainingBalance: number;
  documentChargePaid: boolean;
  // Per-loan Grace Period & Late Payment Interest Settings
  lateInterestEnabled?: boolean;
  gracePeriodDays?: number;
  lateInterestRate?: number;
  lateInterestCalculationType?: "daily" | "weekly" | "monthly" | "one_time";
  lateInterestCalculationBase?: "overdue_installment" | "outstanding_balance";
  compoundingMethod?: "simple" | "compound";
  disbursementDate?: Date;
  guarantorName?: string;
  guarantorNic?: string;
  guarantorPhone?: string;
  guarantorAddress?: string;
  guarantorRelationship?: string;
  status: LoanStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LoanSchema = new Schema<ILoan>(
  {
    loanId: { type: String, required: true, unique: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    loanProductId: {
      type: Schema.Types.ObjectId,
      ref: "LoanProduct",
    },
    assignedEmployeeId: { type: Schema.Types.ObjectId, ref: "User" },
    principalAmount: { type: Number, required: true },
    approvedAmount: { type: Number },
    approvedBy: { type: String },
    approvedAt: { type: Date },
    approvalNotes: { type: String, trim: true },
    durationDays: { type: Number, required: true },
    dailyInterestRate: { type: Number, required: true },
    monthlyInterestRate: { type: Number, required: true },
    arrearsInterestRate: { type: Number, required: true },
    documentChargePercent: { type: Number, required: true },
    totalInterestAmount: { type: Number, required: true },
    dailyInstallment: { type: Number, required: true },
    totalPayable: { type: Number, required: true },
    remainingBalance: { type: Number, required: true },
    documentChargePaid: { type: Boolean, default: false },
    // Per-loan Grace Period & Late Payment Interest Settings
    lateInterestEnabled: { type: Boolean },
    gracePeriodDays: { type: Number },
    lateInterestRate: { type: Number },
    lateInterestCalculationType: {
      type: String,
      enum: ["daily", "weekly", "monthly", "one_time"],
    },
    lateInterestCalculationBase: {
      type: String,
      enum: ["overdue_installment", "outstanding_balance"],
    },
    compoundingMethod: {
      type: String,
      enum: ["simple", "compound"],
    },
    disbursementDate: { type: Date },
    guarantorName: { type: String, trim: true },
    guarantorNic: { type: String, trim: true },
    guarantorPhone: { type: String, trim: true },
    guarantorAddress: { type: String, trim: true },
    guarantorRelationship: { type: String, trim: true },
    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "rejected",
        "active",
        "overdue",
        "completed",
        "settled",
        "cancelled",
      ],
      default: "pending",
    },
    notes: { type: String, trim: true },
  },
  // Two payments saved at the same moment must not overwrite each other's balance
  { timestamps: true, optimisticConcurrency: true }
);

LoanSchema.index({ assignedEmployeeId: 1, createdAt: -1 });
LoanSchema.index({ customerId: 1, createdAt: -1 });
LoanSchema.index({ status: 1, createdAt: -1 });

export const Loan: Model<ILoan> =
  mongoose.models.Loan || mongoose.model<ILoan>("Loan", LoanSchema);
