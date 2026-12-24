// Shared by the form and the Cloudflare function, so keep this file import-free.
const planLengths: Record<string, { days?: number; months?: number }> = {
  day: { days: 3 },
  week: { days: 7 },
  month: { months: 1 },
  quarter: { months: 3 },
  "half-year": { months: 6 },
  year: { months: 12 },
};

export function rentalToday() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Return date for a plan, or "" when the plan or start date is not valid yet.
 * Months keep the same day, or use the last day of a shorter month.
 */
export function rentalEndDate(plan: string | undefined, startDate: string) {
  const length = planLengths[plan ?? ""];
  if (!length || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return "";
  const date = new Date(`${startDate}T00:00:00Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== startDate
  )
    return "";
  if (length.days) date.setUTCDate(date.getUTCDate() + length.days);
  if (length.months) {
    const day = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + length.months);
    if (date.getUTCDate() !== day) date.setUTCDate(0);
  }
  return date.toISOString().slice(0, 10);
}
