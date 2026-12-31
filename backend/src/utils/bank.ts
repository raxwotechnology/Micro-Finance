import { BankAccount } from "@/models/BankAccount";
import { Transaction, type TransactionType } from "@/models/Transaction";

export async function debitBankAccount(options: {
  bankAccountId: string;
  amount: number;
  type: TransactionType;
  description: string;
  reference?: string;
}): Promise<{ error?: string; status?: number }> {
  const { bankAccountId, amount, type, description, reference } = options;
  const account = await BankAccount.findById(bankAccountId);
  if (!account) return { error: "Bank account not found", status: 404 };

  const updated = await BankAccount.findOneAndUpdate(
    { _id: bankAccountId, currentBalance: { $gte: amount } },
    [
      {
        $set: {
          currentBalance: {
            $round: [{ $subtract: ["$currentBalance", amount] }, 2],
          },
        },
      },
    ],
    { new: true, updatePipeline: true }
  );
  if (!updated) {
    return {
      error: `Insufficient balance in ${account.accountName} (Available: Rs. ${account.currentBalance.toLocaleString()})`,
      status: 400,
    };
  }

  await Transaction.create({
    transactionId: `TXN-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    bankAccountId,
    type,
    amount,
    description,
    reference,
    balanceAfter: updated.currentBalance,
    status: "posted",
  });
  return {};
}
