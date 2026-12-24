const format = (value: number, language: string, digits: number) =>
  new Intl.NumberFormat(language, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);

/** A price per litre, "1,649" or "1.649" depending on the language. */
export const formatPrice = (price: number, language: string) => format(price, language, 3);

/** An amount in euros, without the currency sign. */
export const formatAmount = (amount: number, language: string) => format(amount, language, 2);

/** A distance or a difference in cents. */
export const formatTenth = (value: number, language: string) => format(value, language, 1);
