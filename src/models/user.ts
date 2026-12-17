import "server-only";

import mongoose, { type InferSchemaType } from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    // Explicitly select this field only during credential verification.
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      required: true,
      default: "USER",
    },
    isEmailVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["ACTIVE", "DISABLED"],
      required: true,
      default: "ACTIVE",
    },
  },
  { timestamps: true, versionKey: false },
);

userSchema.index({ email: 1 }, { unique: true });

export type UserRecord = InferSchemaType<typeof userSchema>;

export const User =
  mongoose.models.User ?? mongoose.model("User", userSchema);
