import { CurrencyCode } from '../types/hotel';

export const DEFAULT_ETB_PER_USD = 128;

export function convertUsdToCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  etbPerUsd = DEFAULT_ETB_PER_USD,
): number {
  if (currency === 'ETB') {
    return Math.round(amountUsd * etbPerUsd);
  }
  return amountUsd;
}

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode = 'USD',
  etbPerUsd = DEFAULT_ETB_PER_USD,
): string {
  if (currency === 'ETB') {
    const etb = Math.round(amountUsd * etbPerUsd);
    return `ETB ${etb.toLocaleString('en-US')}`;
  }
  return `$${amountUsd.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
