import "server-only";

import mongoose, { type InferSchemaType } from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["INCOME", "EXPENSE"],
      required: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      max: 100_000_000_000,
      validate: {
        validator: Number.isSafeInteger,
        message: "amountMinor must be a safe integer.",
      },
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      match: /^[A-Z]{3}$/,
      default: "INR",
    },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    transactionDate: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 240 },
  },
  { timestamps: true, versionKey: false },
);

transactionSchema.index({ userId: 1, transactionDate: -1, _id: -1 });
transactionSchema.index({ userId: 1, type: 1, transactionDate: -1 });

export type TransactionRecord = InferSchemaType<typeof transactionSchema>;

export const Transaction =
  mongoose.models.Transaction ?? mongoose.model("Transaction", transactionSchema);
