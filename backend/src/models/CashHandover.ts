import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICashHandover extends Document {
  handoverId: string;
  employeeId?: mongoose.Types.ObjectId;
  totalCollected: number;
  totalExpenses: number;
  cashHandedOver: number;
  cashActuallyReceived?: number;
  differenceAmount?: number;
  status: "pending" | "verified" | "difference_found" | "rejected";
  remarks?: string;
  handoverDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CashHandoverSchema = new Schema<ICashHandover>(
  {
    handoverId: { type: String, required: true, unique: true, trim: true },
    employeeId: { type: Schema.Types.ObjectId, ref: "User" },
    totalCollected: { type: Number, required: true, default: 0 },
    totalExpenses: { type: Number, required: true, default: 0 },
    cashHandedOver: { type: Number, required: true },
    cashActuallyReceived: { type: Number },
    differenceAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "verified", "difference_found", "rejected"],
      default: "pending",
    },
    remarks: { type: String, trim: true },
    handoverDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

CashHandoverSchema.index({ employeeId: 1, handoverDate: -1 });

export const CashHandover: Model<ICashHandover> =
  mongoose.models.CashHandover ||
  mongoose.model<ICashHandover>("CashHandover", CashHandoverSchema);
