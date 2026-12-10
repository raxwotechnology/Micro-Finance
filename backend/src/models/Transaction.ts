import mongoose, { Schema, Document, Model } from "mongoose";

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "transfer_in"
  | "transfer_out"
  | "loan_disbursement"
  | "collection"
  | "expense"
  | "salary_payment";

export interface ITransaction extends Document {
  transactionId: string;
  bankAccountId: mongoose.Types.ObjectId;
  type: TransactionType;
  amount: number;
  description: string;
  reference?: string;
  balanceAfter: number;
  status: "pending" | "posted" | "reversed";
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    transactionId: { type: String, required: true, unique: true, trim: true },
    bankAccountId: {
      type: Schema.Types.ObjectId,
      ref: "BankAccount",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "deposit",
        "withdrawal",
        "transfer_in",
        "transfer_out",
        "loan_disbursement",
        "collection",
        "expense",
        "salary_payment",
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    description: { type: String, required: true, trim: true },
    reference: { type: String, trim: true },
    balanceAfter: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "posted", "reversed"],
      default: "posted",
    },
  },
  { timestamps: true }
);

export const Transaction: Model<ITransaction> =
  mongoose.models.Transaction ||
  mongoose.model<ITransaction>("Transaction", TransactionSchema);
