export type TransactionType = "income" | "expense";

/** Money is stored as an integer in the currency's smallest unit. */
export interface TransactionDTO {
  id: string;
  type: TransactionType;
  amountMinor: number;
  currency: string;
  category: string;
  date: string;
  note?: string;
}
