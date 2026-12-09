import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISchedule extends Document {
  loanId: mongoose.Types.ObjectId;
  installmentNumber: number;
  dueDate: Date;
  amount: number;
  principal: number;
  interest: number;
  paidAmount: number;
  status: "pending" | "paid" | "overdue";
  createdAt: Date;
  updatedAt: Date;
}

const ScheduleSchema: Schema = new Schema(
  {
    loanId: {
      type: Schema.Types.ObjectId,
      ref: "Loan",
      required: true,
    },
    installmentNumber: {
      type: Number,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    principal: {
      type: Number,
      required: true,
    },
    interest: {
      type: Number,
      required: true,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "overdue"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const Schedule: Model<ISchedule> =
  mongoose.models.Schedule || mongoose.model<ISchedule>("Schedule", ScheduleSchema);

export default Schedule;
