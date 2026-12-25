export const OUNCE_GRAMS = 31.1035;
export const PROFIT_RATE = 0.07;
export const VAT_RATE = 0.09;
export const MITHQAL_GRAM18 = 4.6083;

export type CoinKey = 'emami' | 'bahar' | 'half' | 'quarter' | 'gram';

export interface CoinSpec {
  label: string;
  weightGrams: number;
  karatFactor: number;
}

export const COINS: Record<CoinKey, CoinSpec> = {
  emami: { label: 'تمام بهار آزادی', weightGrams: 8.133, karatFactor: 0.9 },
  bahar: { label: 'بهار آزادی', weightGrams: 8.133, karatFactor: 0.9 },
  half: { label: 'نیم بهار آزادی', weightGrams: 4.0665, karatFactor: 0.9 },
  quarter: { label: 'ربع بهار آزادی', weightGrams: 2.03325, karatFactor: 0.9 },
  gram: { label: 'سکه گرمی', weightGrams: 1.01, karatFactor: 0.9 },
};

export function toNumber(value: string | number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const normalized = String(value)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,٬\s]/g, '')
    .replace(/٫/g, '.');
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

export interface JewelryResult {
  baseValue: number;
  wage: number;
  profit: number;
  vat: number;
  total: number;
}

export function calculateJewelry(params: {
  weightGrams: number;
  gram18Price: number;
  wagePercent: number;
}): JewelryResult {
  const { weightGrams, gram18Price, wagePercent } = params;
  const w = Math.max(0, weightGrams || 0);
  const p = Math.max(0, gram18Price || 0);
  const wp = Math.max(0, wagePercent || 0);
  const baseValue = w * p;
  const wage = baseValue * (wp / 100);
  const profit = (baseValue + wage) * PROFIT_RATE;
  const vat = (wage + profit) * VAT_RATE;
  const total = baseValue + wage + profit + vat;
  return {
    baseValue: Math.round(baseValue),
    wage: Math.round(wage),
    profit: Math.round(profit),
    vat: Math.round(vat),
    total: Math.round(total),
  };
}

export interface BubbleResult {
  intrinsicValue: number;
  bubbleAmount: number;
  bubblePercent: number;
}

export function calculateCoinBubble(
  coinMarketPrice: number,
  ounceUsd: number,
  dollarToman: number,
  coin: CoinKey = 'emami',
  mintingFee: number = 0,
): BubbleResult {
  const spec = COINS[coin] || COINS.emami;
  const pureGoldGrams = spec.weightGrams * spec.karatFactor;
  const intrinsic =
    (pureGoldGrams / OUNCE_GRAMS) * Math.max(0, ounceUsd || 0) * Math.max(0, dollarToman || 0) +
    Math.max(0, mintingFee || 0);
  const market = Math.max(0, coinMarketPrice || 0);
  const bubbleAmount = market - intrinsic;
  const bubblePercent = intrinsic > 0 ? (bubbleAmount / intrinsic) * 100 : 0;
  return {
    intrinsicValue: Math.round(intrinsic),
    bubbleAmount: Math.round(bubbleAmount),
    bubblePercent: parseFloat(bubblePercent.toFixed(2)),
  };
}

export function mithqalToGram18(mithqalPrice: number): number {
  return Math.max(0, mithqalPrice || 0) / MITHQAL_GRAM18;
}

export function gram18ToMithqal(gram18Price: number): number {
  return Math.max(0, gram18Price || 0) * MITHQAL_GRAM18;
}

export function convertKaratPrice(price: number, fromKarat: number, toKarat: number): number {
  const from = fromKarat > 0 ? fromKarat : 750;
  const to = toKarat > 0 ? toKarat : 750;
  return Math.max(0, price || 0) * (to / from);
}

export function fearGreedFromBubble(bubblePercent: number): { score: number; label: string } {
  const b = Number.isFinite(bubblePercent) ? bubblePercent : 0;
  const score = Math.max(0, Math.min(100, Math.round(50 + b * 1.2)));
  let label = 'متعادل';
  if (score >= 80) label = 'طمع شدید';
  else if (score >= 65) label = 'طمع';
  else if (score >= 55) label = 'کمی گرم';
  else if (score <= 20) label = 'ترس شدید';
  else if (score <= 35) label = 'ترس';
  else if (score <= 45) label = 'کمی سرد';
  return { score, label };
}

export interface ScenarioResult {
  gram18Price: number;
  coinPrices: Record<CoinKey, number>;
}

export function simulateScenario(ounceUsd: number, dollarToman: number): ScenarioResult {
  const o = Math.max(0, ounceUsd || 0);
  const d = Math.max(0, dollarToman || 0);
  const gram24 = (o * d) / OUNCE_GRAMS;
  const gram18Price = gram24 * 0.75;
  const coinPrices = {} as Record<CoinKey, number>;
  (Object.keys(COINS) as CoinKey[]).forEach((k) => {
    const spec = COINS[k];
    coinPrices[k] = Math.round(gram24 * spec.weightGrams * spec.karatFactor);
  });
  return { gram18Price: Math.round(gram18Price), coinPrices };
}
