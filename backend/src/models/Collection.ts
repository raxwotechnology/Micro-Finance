import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICollection extends Document {
  receiptNumber: string;
  loanId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  employeeId?: mongoose.Types.ObjectId;
  amountPaid: number;
  expectedPayment?: number;
  principalAmount?: number;
  interestAmount?: number;
  documentChargeAmount: number;
  penaltyAmount?: number;
  arrearsInterestAmount?: number;
  principalPaid?: number;
  lateInterestPaid?: number;
  totalReceived: number;
  balanceAfter?: number;
  paymentMethod: "cash" | "bank_transfer" | "online";
  status: "paid" | "partial" | "missed" | "overdue" | "reversed";
  paymentAllocation?: Array<{
    installmentNumber: number;
    type: "principal" | "late_interest";
    amount: number;
  }>;
  installmentDates?: string[];
  notes?: string;
  collectedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CollectionSchema = new Schema<ICollection>(
  {
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    loanId: { type: Schema.Types.ObjectId, ref: "Loan", required: true },
    customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "User" },
    amountPaid: { type: Number, required: true },
    expectedPayment: { type: Number, default: 0 },
    principalAmount: { type: Number, default: 0 },
    interestAmount: { type: Number, default: 0 },
    documentChargeAmount: { type: Number, default: 0 },
    penaltyAmount: { type: Number, default: 0 },
    arrearsInterestAmount: { type: Number, default: 0 },
    principalPaid: { type: Number, default: 0 },
    lateInterestPaid: { type: Number, default: 0 },
    totalReceived: { type: Number, required: true },
    balanceAfter: { type: Number },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "online"],
      default: "cash",
    },
    status: {
      type: String,
      enum: ["paid", "partial", "missed", "overdue", "reversed"],
      default: "paid",
    },
    paymentAllocation: [{
      installmentNumber: { type: Number },
      type: { type: String, enum: ["principal", "late_interest"] },
      amount: { type: Number },
    }],
    installmentDates: [{ type: String }],
    notes: { type: String, trim: true },
    collectedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

CollectionSchema.index({ employeeId: 1, collectedAt: -1 });
CollectionSchema.index({ loanId: 1, collectedAt: -1 });
CollectionSchema.index({ customerId: 1, collectedAt: -1 });
CollectionSchema.index({ collectedAt: -1 });

export const Collection: Model<ICollection> =
  mongoose.models.Collection ||
  mongoose.model<ICollection>("Collection", CollectionSchema);
