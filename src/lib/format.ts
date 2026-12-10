const numberFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Absolute amount with two decimals, e.g. 1,250.00 */
export function formatNumber(value: number): string {
  return numberFormatter.format(Math.abs(value));
}

/** Signed amount with the taka symbol, e.g. ৳1,250.00 or −৳1,250.00 */
export function formatCurrency(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}৳${formatNumber(value)}`;
}

/** Signed amount without a currency symbol, e.g. −1,250.00 */
export function formatSignedNumber(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}${formatNumber(value)}`;
}
