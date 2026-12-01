const takaNumberFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBdt(amount: number): string {
  const normalizedAmount = Object.is(amount, -0) ? 0 : amount;
  return `৳ ${takaNumberFormat.format(normalizedAmount)}`;
}

export function formatBdtFromCents(amountInCents: number): string {
  return formatBdt(amountInCents / 100);
}
