import mongoose, { Schema, Document } from "mongoose";

export interface IHolidayConfig extends Document {
  weeklyOffDays: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  autoShiftSchedulesOnDisburse: boolean;
  excludeHolidaysFromArrears: boolean;
  updatedAt: Date;
}

const HolidayConfigSchema = new Schema<IHolidayConfig>(
  {
    weeklyOffDays: { type: [Number], default: [] },
    autoShiftSchedulesOnDisburse: { type: Boolean, default: true },
    excludeHolidaysFromArrears: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const HolidayConfig =
  mongoose.models.HolidayConfig ||
  mongoose.model<IHolidayConfig>("HolidayConfig", HolidayConfigSchema);
