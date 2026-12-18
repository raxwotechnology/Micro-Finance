import mongoose, { Schema, Document } from "mongoose";

export interface IHoliday extends Document {
  date: string; // YYYY-MM-DD
  title: string;
  type: "public" | "company";
  notes?: string;
  scheduleShifted: boolean;
  shiftedLoansCount: number;
  shiftedInstallmentsCount: number;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const HolidaySchema = new Schema<IHoliday>(
  {
    date: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["public", "company"],
      default: "company",
    },
    notes: { type: String, trim: true },
    scheduleShifted: { type: Boolean, default: false },
    shiftedLoansCount: { type: Number, default: 0 },
    shiftedInstallmentsCount: { type: Number, default: 0 },
    createdBy: { type: String },
  },
  { timestamps: true }
);

export const Holiday =
  mongoose.models.Holiday || mongoose.model<IHoliday>("Holiday", HolidaySchema);
