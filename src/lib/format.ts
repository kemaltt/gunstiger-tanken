/** "1.649" or "1,649", depending on the language. */
export const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(price);

/** An amount in euros with two decimals, without the currency sign. */
export const formatAmount = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

/** A distance or a difference in cents, with one decimal. */
export const formatTenth = (value: number, locale: string) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
