export interface GoldCalcParams {
  weightGrams: number;
  rawPricePerGram: number; // قیمت هر گرم طلای ۱۸ عیار خام
  wagePercent: number; // درصد اجرت
  profitPercent: number; // درصد سود طلافروش (عرفاً ۷٪)
}

export interface GoldCalcResult {
  rawGoldTotal: number;
  wageAmount: number;
  profitAmount: number;
  vatAmount: number; // ۹ درصد مالیات ارزش افزوده فقط روی مجموع اجرت و سود طبق قانون جدید
  finalPayable: number;
  effectivePricePerGram: number;
}

export function calculateGoldPurchase(params: GoldCalcParams): GoldCalcResult {
  const { weightGrams, rawPricePerGram, wagePercent, profitPercent } = params;

  const rawGoldTotal = weightGrams * rawPricePerGram;
  const wageAmount = rawGoldTotal * (wagePercent / 100);
  const profitAmount = (rawGoldTotal + wageAmount) * (profitPercent / 100);
  const vatAmount = (wageAmount + profitAmount) * 0.09;
  const finalPayable = rawGoldTotal + wageAmount + profitAmount + vatAmount;
  const effectivePricePerGram = weightGrams > 0 ? finalPayable / weightGrams : 0;

  return {
    rawGoldTotal: Math.round(rawGoldTotal),
    wageAmount: Math.round(wageAmount),
    profitAmount: Math.round(profitAmount),
    vatAmount: Math.round(vatAmount),
    finalPayable: Math.round(finalPayable),
    effectivePricePerGram: Math.round(effectivePricePerGram),
  };
}

export interface CoinBubbleParams {
  coinPriceRials: number;
  coinWeightGrams: number;
  coinPurity: number; // عیار مثلاً ۰.۹۰۰ برای بهار آزادی
  globalOunceUsd: number;
  freeMarketUsdToRials: number;
}

export function calculateCoinBubble(params: CoinBubbleParams) {
  const { coinPriceRials, coinWeightGrams, coinPurity, globalOunceUsd, freeMarketUsdToRials } = params;
  const pureGoldWeight = coinWeightGrams * (coinPurity / 0.9999);
  const intrinsicValueRials = (pureGoldWeight / 31.1035) * globalOunceUsd * freeMarketUsdToRials;
  const bubbleRials = coinPriceRials - intrinsicValueRials;
  const bubblePercent = intrinsicValueRials > 0 ? (bubbleRials / intrinsicValueRials) * 100 : 0;

  return {
    intrinsicValueRials: Math.round(intrinsicValueRials),
    bubbleRials: Math.round(bubbleRials),
    bubblePercent: parseFloat(bubblePercent.toFixed(2)),
  };
}
