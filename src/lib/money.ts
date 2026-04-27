export function formatCents(cents: number, currency = "CNY"): string {
  const value = cents / 100;
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);
}
