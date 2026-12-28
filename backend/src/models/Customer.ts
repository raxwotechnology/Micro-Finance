import mongoose, { Schema, Document, Model } from "mongoose";

export type CustomerAccountStatus =
  | "active"
  | "inactive"
  | "restricted"
  | "blacklisted";

export type VerificationStatus = "pending" | "verified" | "rejected";

export interface ICustomer extends Document {
  userId?: mongoose.Types.ObjectId;
  customerId: string;
  fullName: string;
  nameWithInitials?: string;
  nic: string;
  dateOfBirth?: string;
  gender?: string;
  maritalStatus?: string;
  phone: string;
  whatsappNumber?: string;
  email?: string;
  nationality?: string;
  occupation?: string;
  registrationDate?: string;

  address: string;
  district?: string;
  province?: string;
  postalCode?: string;
  secondaryPhone?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyRelationship?: string;

  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessOwner?: string;
  businessStartDate?: string;
  dailyIncome?: number;
  businessStatus?: string;
  shopVerificationDate?: string;
  shopVerifiedBy?: string;

  monthlyIncome?: number;
  otherIncome?: number;
  monthlyExpenses?: number;

  assignedEmployeeId?: mongoose.Types.ObjectId;
  collectionOfficer?: string;
  assignedDate?: string;
  locationArea?: string;
  adminRemarks?: string;

  accountStatus: CustomerAccountStatus;
  verificationStatus: VerificationStatus;
  restrictionDetails?: {
    restrictionType?: string;
    reason?: string;
    evidenceUrl?: string;
    restrictedDate?: string;
    restrictedBy?: string;
    reviewDate?: string;
    adminRemarks?: string;
  };
  guarantor?: {
    fullName?: string;
    nic?: string;
    phone?: string;
    address?: string;
    relationship?: string;
  };
  documents?: {
    nicFrontUrl?: string;
    nicBackUrl?: string;
    shopPhotoUrl?: string;
    shopWithCustomerUrl?: string;
    signatureUrl?: string;
    otherDocUrl?: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    customerId: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    nameWithInitials: { type: String, trim: true },
    nic: { type: String, required: true, unique: true, trim: true },
    dateOfBirth: { type: String, trim: true },
    gender: { type: String, trim: true },
    maritalStatus: { type: String, trim: true },
    phone: { type: String, required: true, trim: true },
    whatsappNumber: { type: String, trim: true },
    email: { type: String, trim: true },
    nationality: { type: String, trim: true },
    occupation: { type: String, trim: true },
    registrationDate: { type: String, trim: true },

    address: { type: String, required: true, trim: true },
    district: { type: String, trim: true },
    province: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    secondaryPhone: { type: String, trim: true },
    emergencyContactName: { type: String, trim: true },
    emergencyContactPhone: { type: String, trim: true },
    emergencyRelationship: { type: String, trim: true },

    businessName: { type: String, trim: true },
    businessType: { type: String, trim: true },
    businessAddress: { type: String, trim: true },
    businessPhone: { type: String, trim: true },
    businessOwner: { type: String, trim: true },
    businessStartDate: { type: String, trim: true },
    dailyIncome: { type: Number, default: 0 },
    businessStatus: { type: String, trim: true },
    shopVerificationDate: { type: String, trim: true },
    shopVerifiedBy: { type: String, trim: true },

    monthlyIncome: { type: Number, default: 0 },
    otherIncome: { type: Number, default: 0 },
    monthlyExpenses: { type: Number, default: 0 },

    assignedEmployeeId: { type: Schema.Types.ObjectId, ref: "User" },
    collectionOfficer: { type: String, trim: true },
    assignedDate: { type: String, trim: true },
    locationArea: { type: String, trim: true },
    adminRemarks: { type: String, trim: true },

    accountStatus: {
      type: String,
      enum: ["active", "inactive", "restricted", "blacklisted"],
      default: "active",
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    restrictionDetails: {
      restrictionType: { type: String, trim: true },
      reason: { type: String, trim: true },
      evidenceUrl: { type: String, trim: true },
      restrictedDate: { type: String, trim: true },
      restrictedBy: { type: String, trim: true },
      reviewDate: { type: String, trim: true },
      adminRemarks: { type: String, trim: true },
    },
    guarantor: {
      fullName: { type: String, trim: true },
      nic: { type: String, trim: true },
      phone: { type: String, trim: true },
      address: { type: String, trim: true },
      relationship: { type: String, trim: true },
    },
    documents: {
      nicFrontUrl: { type: String, trim: true },
      nicBackUrl: { type: String, trim: true },
      shopPhotoUrl: { type: String, trim: true },
      shopWithCustomerUrl: { type: String, trim: true },
      signatureUrl: { type: String, trim: true },
      otherDocUrl: { type: String, trim: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CustomerSchema.index({ assignedEmployeeId: 1, createdAt: -1 });
CustomerSchema.index({ userId: 1 });

export const Customer: Model<ICustomer> =
  mongoose.models.Customer ||
  mongoose.model<ICustomer>("Customer", CustomerSchema);
