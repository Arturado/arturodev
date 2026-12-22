// Approved commercial scales, independent by currency and configurable by category.
// IDs are stable; labels are indicative and do not constitute quotes.
const CLP = [
  { id: 'tier_1', es: 'Menos de $500.000', en: 'Under CLP 500,000' },
  { id: 'tier_2', es: '$500.000–$1.500.000', en: 'CLP 500,000–1,500,000' },
  { id: 'tier_3', es: '$1.500.000–$3.000.000', en: 'CLP 1,500,000–3,000,000' },
  { id: 'tier_4', es: '$3.000.000–$6.000.000', en: 'CLP 3,000,000–6,000,000' },
  { id: 'tier_5', es: 'Más de $6.000.000', en: 'Over CLP 6,000,000' },
] as const;
const USD = [
  { id: 'tier_1', es: 'Menos de US$500', en: 'Under US$500' },
  { id: 'tier_2', es: 'US$500–US$1.500', en: 'US$500–US$1,500' },
  { id: 'tier_3', es: 'US$1.500–US$3.000', en: 'US$1,500–US$3,000' },
  { id: 'tier_4', es: 'US$3.000–US$6.000', en: 'US$3,000–US$6,000' },
  { id: 'tier_5', es: 'Más de US$6.000', en: 'Over US$6,000' },
] as const;

export const R4_BUDGET_CATALOG = {
  online_store: { CLP: [...CLP], USD: [...USD] },
  integration_automation: { CLP: [...CLP], USD: [...USD] },
  custom_software: { CLP: [...CLP], USD: [...USD] },
  audit_modernization: { CLP: [...CLP], USD: [...USD] },
  other_need: { CLP: [...CLP], USD: [...USD] },
} as const;

export function approvedBudgetRange(
  categoryId: string,
  currency: string,
  rangeId: string,
) {
  if (
    !Object.hasOwn(R4_BUDGET_CATALOG, categoryId) ||
    (currency !== 'CLP' && currency !== 'USD')
  )
    return null;
  const ranges =
    R4_BUDGET_CATALOG[categoryId as keyof typeof R4_BUDGET_CATALOG][currency];
  return ranges.find((range) => range.id === rangeId) ?? null;
}
