import mongoose, { Schema, Document, Model } from "mongoose";

export interface IExpense extends Document {
  employeeId?: mongoose.Types.ObjectId;
  category:
    | "fuel"
    | "transport"
    | "food"
    | "mobile_internet"
    | "office"
    | "loan_disbursement"
    | "salary"
    | "commission"
    | "other";
  amount: number;
  description: string;
  date: Date;
  status: "pending" | "approved" | "rejected";
  paymentMethod?: "cash" | "bank";
  bankAccountId?: mongoose.Types.ObjectId;
  reference?: string;
  payrollMonth?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "User" },
    category: {
      type: String,
      enum: [
        "fuel",
        "transport",
        "food",
        "mobile_internet",
        "office",
        "loan_disbursement",
        "salary",
        "commission",
        "other",
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    description: { type: String, required: true, trim: true },
    date: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank"],
      default: "cash",
    },
    bankAccountId: { type: Schema.Types.ObjectId, ref: "BankAccount" },
    reference: { type: String, trim: true },
    payrollMonth: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Expense: Model<IExpense> =
  mongoose.models.Expense || mongoose.model<IExpense>("Expense", ExpenseSchema);
