import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBankAccount extends Document {
  accountName: string;
  accountNumber: string;
  bankName?: string;
  branch?: string;
  openingBalance: number;
  currentBalance: number;
  status: "active" | "inactive" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const BankAccountSchema = new Schema<IBankAccount>(
  {
    accountName: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, unique: true, trim: true },
    bankName: { type: String, trim: true },
    branch: { type: String, trim: true },
    openingBalance: { type: Number, required: true },
    currentBalance: { type: Number, required: true },
    status: {
      type: String,
      enum: ["active", "inactive", "closed"],
      default: "active",
    },
  },
  { timestamps: true }
);

export const BankAccount: Model<IBankAccount> =
  mongoose.models.BankAccount ||
  mongoose.model<IBankAccount>("BankAccount", BankAccountSchema);
