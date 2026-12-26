export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

interface LoanAmounts {
  approvedAmount?: number;
  principalAmount?: number;
  totalInterestAmount?: number;
}

/** Amount the customer really received. */
export function loanPrincipal(loan?: LoanAmounts | null): number {
  return Number(loan?.approvedAmount || loan?.principalAmount || 0);
}

/**
 * Splits an installment payment (without late interest and document charge) into
 * capital and interest, in the same proportion as the whole loan.
 */
export function splitCapitalAndInterest(
  loan: LoanAmounts | null | undefined,
  installmentPaid: number
): { capital: number; interest: number } {
  const principal = loanPrincipal(loan);
  const totalInterest = Number(loan?.totalInterestAmount || 0);
  const payable = principal + totalInterest;
  const interest =
    payable > 0 ? round2((installmentPaid * totalInterest) / payable) : 0;
  return { capital: round2(installmentPaid - interest), interest };
}
