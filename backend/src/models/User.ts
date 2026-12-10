import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "admin" | "employee" | "customer";

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  basicSalary?: number;
  bankAccount?: string;
  bankName?: string;
  commissionRate?: number;
  salaryEffectiveDate?: string;
  assignedCustomers?: any[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "employee", "customer"],
      default: "customer",
    },
    isActive: { type: Boolean, default: true },
    basicSalary: { type: Number, default: 0 },
    bankAccount: { type: String, trim: true, default: "" },
    bankName: { type: String, trim: true, default: "" },
    commissionRate: { type: Number, default: 2 },
    salaryEffectiveDate: { type: String, trim: true },
    assignedCustomers: [{ type: Schema.Types.ObjectId, ref: "Customer" }],
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
