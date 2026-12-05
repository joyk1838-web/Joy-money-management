import { CurrencyCode, ExchangeRates } from '../types/finance';

export const DEFAULT_EXCHANGE_RATES: ExchangeRates = {
  MYR: 1,
  BDT: 27.5,
  USD: 0.225,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  MYR: 'RM',
  BDT: '৳',
  USD: '$',
};

export const CURRENCY_NAMES: Record<CurrencyCode, string> = {
  MYR: 'Malaysian Ringgit (MYR)',
  BDT: 'Bangladeshi Taka (BDT)',
  USD: 'US Dollar (USD)',
};

/**
 * Converts an amount from one currency to another using MYR as the base pivot.
 */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: ExchangeRates = DEFAULT_EXCHANGE_RATES
): number {
  if (from === to) return amount;
  if (!amount || isNaN(amount)) return 0;

  // Convert `from` to MYR base
  const rateFrom = rates[from] || 1;
  const inMYR = from === 'MYR' ? amount : amount / rateFrom;

  // Convert MYR base to `to`
  const rateTo = rates[to] || 1;
  const result = to === 'MYR' ? inMYR : inMYR * rateTo;

  return Math.round((result + Number.EPSILON) * 100) / 100;
}

/**
 * Formats a number nicely with currency symbol and thousands separator.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'MYR',
  options?: { showSign?: boolean; compact?: boolean }
): string {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount || 0);

  let formattedNumber: string;

  if (options?.compact && absAmount >= 1000000) {
    formattedNumber = (absAmount / 1000000).toFixed(2) + 'M';
  } else if (options?.compact && absAmount >= 10000) {
    formattedNumber = (absAmount / 1000).toFixed(1) + 'k';
  } else {
    formattedNumber = absAmount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  const sign = isNegative ? '-' : options?.showSign && amount > 0 ? '+' : '';
  return `${sign}${symbol} ${formattedNumber}`;
}
