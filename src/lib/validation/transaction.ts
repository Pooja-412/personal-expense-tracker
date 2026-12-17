import { z } from "zod";

export const transactionInputSchema = z.object({
  type: z.enum(["income", "expense"]),
  amountMinor: z.number().int().positive().max(100_000_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/),
  category: z.string().trim().min(1).max(40),
  date: z.iso.date(),
  note: z.string().trim().max(240).optional(),
}).strict();

export type TransactionInput = z.infer<typeof transactionInputSchema>;
