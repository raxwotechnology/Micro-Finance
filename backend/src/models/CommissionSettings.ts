import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICommissionSettings extends Document {
  method: "percentage" | "fixed_per_collection" | "target" | "performance";
  percentageRate: number;
  fixedPerCollection: number;
  monthlyTargetBonus: number;
  updatedAt: Date;
  createdAt: Date;
}

const CommissionSettingsSchema = new Schema<ICommissionSettings>(
  {
    method: {
      type: String,
      enum: ["percentage", "fixed_per_collection", "target", "performance"],
      default: "percentage",
    },
    percentageRate: { type: Number, default: 2 },
    fixedPerCollection: { type: Number, default: 50 },
    monthlyTargetBonus: { type: Number, default: 5000 },
  },
  { timestamps: true }
);

export const CommissionSettings: Model<ICommissionSettings> =
  mongoose.models.CommissionSettings ||
  mongoose.model<ICommissionSettings>("CommissionSettings", CommissionSettingsSchema);
