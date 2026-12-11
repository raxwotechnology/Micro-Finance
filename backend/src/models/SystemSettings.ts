import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISystemSettings extends Document {
  companyName?: string;
  businessRegistrationNo?: string;
  email?: string;
  phone?: string;
  address?: string;
  passwordPolicy?: "standard" | "strong";
  sessionTimeoutMinutes?: number;
  enable2FA?: boolean;
  enableSMSNotifications?: boolean;
  enableEmailNotifications?: boolean;
  enableSystemAlerts?: boolean;
  currency?: string;
  timezone?: string;
  businessHoursStart?: string;
  businessHoursEnd?: string;
  customerIDPrefix?: string;
  loanIDPrefix?: string;
  employeeIDPrefix?: string;
  paymentIDPrefix?: string;
  maintenanceMode?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
    companyName: { type: String, trim: true },
    businessRegistrationNo: { type: String, trim: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    passwordPolicy: {
      type: String,
      enum: ["standard", "strong"],
      default: "standard",
    },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    enable2FA: { type: Boolean, default: false },
    enableSMSNotifications: { type: Boolean, default: true },
    enableEmailNotifications: { type: Boolean, default: true },
    enableSystemAlerts: { type: Boolean, default: true },
    currency: { type: String, default: "LKR" },
    timezone: { type: String, default: "Asia/Colombo" },
    businessHoursStart: { type: String, default: "09:00" },
    businessHoursEnd: { type: String, default: "17:00" },
    customerIDPrefix: { type: String, default: "CUS" },
    loanIDPrefix: { type: String, default: "LN" },
    employeeIDPrefix: { type: String, default: "EMP" },
    paymentIDPrefix: { type: String, default: "PAY" },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SystemSettings: Model<ISystemSettings> =
  mongoose.models.SystemSettings ||
  mongoose.model<ISystemSettings>("SystemSettings", SystemSettingsSchema);
