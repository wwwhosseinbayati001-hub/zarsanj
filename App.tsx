import React, { useState, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

// --- رابط‌ها و ساختار داده‌ها ---
interface MarketRate {
  key: string;
  name: string;
  category: 'gold' | 'coin' | 'currency' | 'global';
  priceToman: number;
  changePercent?: number;
  unit: string;
  isStale?: boolean;
}

type TabType = 'rates' | 'calc' | 'analysis' | 'settings';
type CalcSubType = 'buy' | 'sell' | 'exchange' | 'bubble';

const THEME = {
  bg: '#0B0D12',
  card: '#151922',
  border: '#232936',
  gold: '#E5B95C',
  goldLight: '#FFF1D0',
  text: '#FFFFFF',
  textMuted: '#8E9BAE',
  green: '#59D6A1',
  red: '#FF6B6B',
  inputBg: '#1C2230',
};

const fmt = (num: number): string => {
  if (isNaN(num) || num === null || num === undefined) return '۰';
  return Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('rates');
  const [calcSubTab, setCalcSubTab] = useState<CalcSubType>('buy');
  const [rateFilter, setRateFilter] = useState<'all' | 'gold' | 'coin' | 'currency' | 'global'>('all');

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [rates, setRates] = useState<Record<string, MarketRate>>({});

  // استیت‌های ماشین‌حساب
  const [gramPrice, setGramPrice] = useState<string>('4500000');
  const [weight, setWeight] = useState<string>('2.5');
  const [wage, setWage] = useState<string>('12');
  const [profit, setProfit] = useState<string>('7');

  // تعویض طلا
  const [oldWeight, setOldWeight] = useState<string>('3.0');
  const [newWeight, setNewWeight] = useState<string>('3.5');
  const [newWage, setNewWage] = useState<string>('15');

  // حباب‌سنج
  const [ouncePrice, setOuncePrice] = useState<string>('2650');
  const [dollarPrice, setDollarPrice] = useState<string>('70000');
  const [coinMarketPrice, setCoinMarketPrice] = useState<string>('52000000');
  const [selectedCoin, setSelectedCoin] = useState<'emami' | 'bahar' | 'half' | 'quarter' | 'grami'>('emami');

  // دریافت نرخ‌ها از API
  const fetchRates = async () => {
    try {
      // 1. دریافت نرخ‌های ایران (بر حسب تومان)
      const resIran = await fetch(
        'https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest-toman.json'
      );
      const iranData = await resIran.json();

      // 2. دریافت کریپتو و اونس جهانی
      let btcUsd = 0;
      let ethUsd = 0;
      let paxgUsd = 2650;
      try {
        const resCrypto = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,pax-gold&vs_currencies=usd'
        );
        const cryptoData = await resCrypto.json();
        btcUsd = cryptoData.bitcoin?.usd || 0;
        ethUsd = cryptoData.ethereum?.usd || 0;
        paxgUsd = cryptoData['pax-gold']?.usd || 2650;
      } catch (err) {
        console.log('Crypto fetch fallback used');
      }

      const usdFree = iranData['USD_IRR_FREE']?.p || 70000;
      const g18 = iranData['GOLD_18K_IRR']?.p || 4500000;

      // تنظیم پیش‌فرض‌های ماشین‌حساب با دیتای زنده
      if (g18 > 0) setGramPrice(g18.toString());
      if (usdFree > 0) setDollarPrice(usdFree.toString());
      if (paxgUsd > 0) setOuncePrice(Math.round(paxgUsd).toString());
      if (iranData['COIN_EMAMI_IRR']?.p) {
        setCoinMarketPrice(iranData['COIN_EMAMI_IRR'].p.toString());
      }

      const parsedRates: Record<string, MarketRate> = {
        // طلا
        GOLD_18K: {
          key: 'GOLD_18K',
          name: 'طلای ۱۸ عیار',
          category: 'gold',
          priceToman: g18,
          changePercent: iranData['GOLD_18K_IRR']?.dp,
          unit: 'گرم',
        },
        GOLD_24K: {
          key: 'GOLD_24K',
          name: 'طلای ۲۴ عیار',
          category: 'gold',
          priceToman: iranData['GOLD_24K_IRR']?.p || Math.round((g18 * 24) / 18),
          changePercent: iranData['GOLD_24K_IRR']?.dp,
          unit: 'گرم',
        },
        MITHQAL: {
          key: 'MITHQAL',
          name: 'مثقال طلا (مظنه)',
          category: 'gold',
          priceToman: iranData['GOLD_MITHQAL_IRR']?.p || Math.round(g18 * 4.6083),
          changePercent: iranData['GOLD_MITHQAL_IRR']?.dp,
          unit: 'مثقال',
        },
        GOLD_USED: {
          key: 'GOLD_USED',
          name: 'طلای دست دوم',
          category: 'gold',
          priceToman: iranData['GOLD_USED_IRR']?.p || Math.round(g18 * 0.98),
          unit: 'گرم',
        },

        // سکه‌ها
        COIN_EMAMI: {
          key: 'COIN_EMAMI',
          name: 'سکه امامی (طرح جدید)',
          category: 'coin',
          priceToman: iranData['COIN_EMAMI_IRR']?.p || 52000000,
          changePercent: iranData['COIN_EMAMI_IRR']?.dp,
          unit: 'تمام',
        },
        COIN_BAHAR: {
          key: 'COIN_BAHAR',
          name: 'سکه بهار آزادی (قدیم)',
          category: 'coin',
          priceToman: iranData['COIN_BAHAR_IRR']?.p || 49000000,
          changePercent: iranData['COIN_BAHAR_IRR']?.dp,
          unit: 'تمام',
        },
        COIN_HALF: {
          key: 'COIN_HALF',
          name: 'نیم سکه بهار آزادی',
          category: 'coin',
          priceToman: iranData['COIN_HALF_IRR']?.p || 27000000,
          unit: 'عدد',
        },
        COIN_QUARTER: {
          key: 'COIN_QUARTER',
          name: 'ربع سکه بهار آزادی',
          category: 'coin',
          priceToman: iranData['COIN_QUARTER_IRR']?.p || 17000000,
          unit: 'عدد',
        },
        COIN_GRAMI: {
          key: 'COIN_GRAMI',
          name: 'سکه یک گرمی',
          category: 'coin',
          priceToman: iranData['COIN_GRAMI_IRR']?.p || 8500000,
          unit: 'عدد',
        },

        // ارزها
        USD_FREE: {
          key: 'USD_FREE',
          name: 'دلار آمریکا (آزاد)',
          category: 'currency',
          priceToman: usdFree,
          changePercent: iranData['USD_IRR_FREE']?.dp,
          unit: 'اسکناس',
        },
        USDT: {
          key: 'USDT',
          name: 'تتر (USDT)',
          category: 'currency',
          priceToman: iranData['USDT_IRR']?.p || usdFree,
          unit: 'تتر',
        },
        AED: {
          key: 'AED',
          name: 'درهم امارات',
          category: 'currency',
          priceToman: iranData['AED_IRR_FREE']?.p || Math.round(usdFree / 3.67),
          unit: 'اسکناس',
        },
        EUR: {
          key: 'EUR',
          name: 'یورو',
          category: 'currency',
          priceToman: iranData['EUR_IRR_FREE']?.p || Math.round(usdFree * 1.05),
          unit: 'اسکناس',
        },
        GBP: {
          key: 'GBP',
          name: 'پوند انگلیس',
          category: 'currency',
          priceToman: iranData['GBP_IRR_FREE']?.p || Math.round(usdFree * 1.26),
          unit: 'اسکناس',
        },
        IQD: {
          key: 'IQD',
          name: 'دینار عراق (۱۰۰۰ دینار)',
          category: 'currency',
          priceToman: iranData['IQD_IRR_FREE']?.p || Math.round((usdFree / 1310) * 1000),
          unit: '۱۰۰۰ دینار',
        },

        // جهانی و کریپتو
        GOLD_OUNCE: {
          key: 'GOLD_OUNCE',
          name: 'انس جهانی طلا',
          category: 'global',
          priceToman: Math.round(paxgUsd * usdFree),
          changePercent: 0,
          unit: `$${Math.round(paxgUsd)}`,
        },
        BTC: {
          key: 'BTC',
          name: 'بیت‌کوین (BTC)',
          category: 'global',
          priceToman: Math.round(btcUsd * usdFree),
          unit: `$${fmt(btcUsd)}`,
        },
        ETH: {
          key: 'ETH',
          name: 'اتریوم (ETH)',
          category: 'global',
          priceToman: Math.round(ethUsd * usdFree),
          unit: `$${fmt(ethUsd)}`,
        },
      };

      setRates(parsedRates);
      const now = new Date();
      setLastUpdated(
        `${now.getHours().toString().padStart(2, '۰')}:${now.getMinutes().toString().padStart(2, '۰')}`
      );
      await AsyncStorage.setItem('zarsanj_cached_rates', JSON.stringify(parsedRates));
    } catch (e) {
      console.error('Error fetching rates:', e);
      const cached = await AsyncStorage.getItem('zarsanj_cached_rates');
      if (cached) setRates(JSON.parse(cached));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRates();
  };

  // محاسبات طلا
  const calcResults = useMemo(() => {
    const pGram = parseFloat(gramPrice) || 0;
    const w = parseFloat(weight) || 0;
    const wg = parseFloat(wage) || 0;
    const prf = parseFloat(profit) || 0;

    // خرید طلا از مغازه
    const rawGold = pGram * w;
    const wageAmount = rawGold * (wg / 100);
    const profitAmount = (rawGold + wageAmount) * (prf / 100);
    const taxAmount = (wageAmount + profitAmount) * 0.09; // ۹ درصد مالیات فقط روی اجرت و سود
    const totalBuy = rawGold + wageAmount + profitAmount + taxAmount;

    // فروش طلا به مغازه (طلای بدون اجرت با کسر ۲ درصد سود خریدار)
    const totalSell = rawGold * 0.98;

    // تعویض طلا
    const oW = parseFloat(oldWeight) || 0;
    const nW = parseFloat(newWeight) || 0;
    const nWg = parseFloat(newWage) || 0;
    const oldSellVal = oW * pGram * 0.98;
    const newRaw = nW * pGram;
    const newWgVal = newRaw * (nWg / 100);
    const newPrfVal = (newRaw + newWgVal) * 0.07;
    const newTaxVal = (newWgVal + newPrfVal) * 0.09;
    const newTotalVal = newRaw + newWgVal + newPrfVal + newTaxVal;
    const exchangeDiff = newTotalVal - oldSellVal;

    // حباب سکه
    const oVal = parseFloat(ouncePrice) || 0;
    const dVal = parseFloat(dollarPrice) || 0;
    const mktVal = parseFloat(coinMarketPrice) || 0;

    let coinWeight = 8.133;
    if (selectedCoin === 'bahar') coinWeight = 8.133;
    if (selectedCoin === 'half') coinWeight = 4.066;
    if (selectedCoin === 'quarter') coinWeight = 2.033;
    if (selectedCoin === 'grami') coinWeight = 1.01;

    // ارزش ذاتی بر اساس اونس جهانی و دلار آزاد
    const intrinsicValue = (oVal * dVal * coinWeight * 0.9) / 31.1035;
    const bubbleAmount = mktVal - intrinsicValue;
    const bubblePercent = intrinsicValue > 0 ? (bubbleAmount / intrinsicValue) * 100 : 0;

    return {
      rawGold,
      wageAmount,
      profitAmount,
      taxAmount,
      totalBuy,
      totalSell,
      exchangeDiff,
      intrinsicValue,
      bubbleAmount,
      bubblePercent,
    };
  }, [
    gramPrice,
    weight,
    wage,
    profit,
    oldWeight,
    newWeight,
    newWage,
    ouncePrice,
    dollarPrice,
    coinMarketPrice,
    selectedCoin,
  ]);

  const filteredRates = useMemo(() => {
    const list = Object.values(rates);
    if (rateFilter === 'all') return list;
    return list.filter((item) => item.category === rateFilter);
  }, [rates, rateFilter]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={THEME.bg} />

      {/* نوار بالای صفحه (Header) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.badgeLive}>
            <View style={styles.dotLive} />
            <Text style={styles.badgeText}>{lastUpdated ? `بروز: ${lastUpdated}` : 'زنده'}</Text>
          </View>
        </View>
        <Text style={styles.headerTitle}>زَرسَنج</Text>
      </View>

      {/* بدنه محتوا */}
      <View style={styles.body}>
        {activeTab === 'rates' && (
          <ScrollView
            style={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.gold} />}
          >
            {/* فیلتر دسته‌بندی نرخ‌ها */}
            <View style={styles.filterRow}>
              {(['all', 'gold', 'coin', 'currency', 'global'] as const).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.filterChip, rateFilter === cat && styles.filterChipActive]}
                  onPress={() => setRateFilter(cat)}
                >
                  <Text style={[styles.filterChipText, rateFilter === cat && styles.filterChipTextActive]}>
                    {cat === 'all'
                      ? 'همه'
                      : cat === 'gold'
                      ? 'طلا'
                      : cat === 'coin'
                      ? 'سکه'
                      : cat === 'currency'
                      ? 'ارز آزاد'
                      : 'جهانی'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {loading ? (
              <ActivityIndicator size="large" color={THEME.gold} style={{ marginTop: 40 }} />
            ) : (
              <View style={styles.ratesGrid}>
                {filteredRates.map((item) => (
                  <View key={item.key} style={styles.rateCard}>
                    <View style={styles.rateCardHeader}>
                      <Text style={styles.rateUnit}>{item.unit}</Text>
                      <Text style={styles.rateName}>{item.name}</Text>
                    </View>
                    <View style={styles.rateCardFooter}>
                      {item.changePercent !== undefined && (
                        <Text
                          style={[
                            styles.rateChange,
                            { color: item.changePercent >= 0 ? THEME.green : THEME.red },
                          ]}
                        >
                          {item.changePercent >= 0 ? '+' : ''}
                          {item.changePercent.toFixed(1)}%
                        </Text>
                      )}
                      <Text style={styles.ratePrice}>{fmt(item.priceToman)} ت</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        )}

        {activeTab === 'calc' && (
          <ScrollView style={styles.container}>
            {/* زیرتب‌های ماشین‌حساب */}
            <View style={styles.subTabBar}>
              {(['buy', 'sell', 'exchange', 'bubble'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.subTabItem, calcSubTab === st && styles.subTabItemActive]}
                  onPress={() => setCalcSubTab(st)}
                >
                  <Text style={[styles.subTabText, calcSubTab === st && styles.subTabTextActive]}>
                    {st === 'buy'
                      ? 'خرید طلا'
                      : st === 'sell'
                      ? 'فروش طلا'
                      : st === 'exchange'
                      ? 'تعویض طلا'
                      : 'حباب‌سنج'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* فرم خرید */}
            {calcSubTab === 'buy' && (
              <View style={styles.calcBox}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>قیمت طلای ۱۸ عیار (تومان):</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={gramPrice}
                    onChangeText={setGramPrice}
                  />
                </View>

                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>وزن (گرم):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={weight}
                      onChangeText={setWeight}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.inputLabel}>اجرت ساخت (%):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={wage}
                      onChangeText={setWage}
                    />
                  </View>
                </View>

                <View style={styles.resultCard}>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.rawGold)} تومان</Text>
                    <Text style={styles.resLbl}>ارزش خام طلا:</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.wageAmount)} تومان</Text>
                    <Text style={styles.resLbl}>اجرت ساخت:</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.profitAmount)} تومان</Text>
                    <Text style={styles.resLbl}>سود فروشنده ({profit}%):</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.taxAmount)} تومان</Text>
                    <Text style={styles.resLbl}>مالیات ارزش افزوده (۹٪):</Text>
                  </View>
                  <View style={[styles.resRow, styles.resTotalRow]}>
                    <Text style={styles.resTotalVal}>{fmt(calcResults.totalBuy)} تومان</Text>
                    <Text style={styles.resTotalLbl}>مبلغ کل پرداختی:</Text>
                  </View>
                </View>
              </View>
            )}

            {/* فرم فروش */}
            {calcSubTab === 'sell' && (
              <View style={styles.calcBox}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>قیمت تابلوی طلای ۱۸ عیار:</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={gramPrice}
                    onChangeText={setGramPrice}
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>وزن طلای شما (گرم):</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={weight}
                    onChangeText={setWeight}
                  />
                </View>

                <View style={styles.resultCard}>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.rawGold)} تومان</Text>
                    <Text style={styles.resLbl}>ارزش خام طلا:</Text>
                  </View>
                  <View style={[styles.resRow, styles.resTotalRow]}>
                    <Text style={[styles.resTotalVal, { color: THEME.green }]}>
                      {fmt(calcResults.totalSell)} تومان
                    </Text>
                    <Text style={styles.resTotalLbl}>مبلغ دریافتی شما:</Text>
                  </View>
                  <Text style={styles.hintText}>* محاسبه بر مبنای عرف بازار با کسر ۲٪ سود خریدار بدون کسر اجرت.</Text>
                </View>
              </View>
            )}

            {/* فرم تعویض طلا */}
            {calcSubTab === 'exchange' && (
              <View style={styles.calcBox}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>وزن طلای کهنه شما (گرم):</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={oldWeight}
                    onChangeText={setOldWeight}
                  />
                </View>
                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>وزن طلای نو (گرم):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={newWeight}
                      onChangeText={setNewWeight}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.inputLabel}>اجرت طلای نو (%):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={newWage}
                      onChangeText={setNewWage}
                    />
                  </View>
                </View>

                <View style={styles.resultCard}>
                  <View style={[styles.resRow, styles.resTotalRow]}>
                    <Text
                      style={[
                        styles.resTotalVal,
                        { color: calcResults.exchangeDiff >= 0 ? THEME.gold : THEME.green },
                      ]}
                    >
                      {fmt(Math.abs(calcResults.exchangeDiff))} تومان
                    </Text>
                    <Text style={styles.resTotalLbl}>
                      {calcResults.exchangeDiff >= 0 ? 'مبلغی که باید بپردازید:' : 'مبلغی که طلافروش می‌دهد:'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* فرم حباب‌سنج */}
            {calcSubTab === 'bubble' && (
              <View style={styles.calcBox}>
                <View style={styles.coinSelectRow}>
                  {(['emami', 'bahar', 'half', 'quarter', 'grami'] as const).map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.coinChip, selectedCoin === c && styles.coinChipActive]}
                      onPress={() => setSelectedCoin(c)}
                    >
                      <Text style={[styles.coinChipText, selectedCoin === c && styles.coinChipTextActive]}>
                        {c === 'emami'
                          ? 'امامی'
                          : c === 'bahar'
                          ? 'بهار'
                          : c === 'half'
                          ? 'نیم'
                          : c === 'quarter'
                          ? 'ربع'
                          : 'گرمی'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>قیمت بازار سکه (تومان):</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={coinMarketPrice}
                    onChangeText={setCoinMarketPrice}
                  />
                </View>
                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>انس جهانی ($):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={ouncePrice}
                      onChangeText={setOuncePrice}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.inputLabel}>دلار آزاد (تومان):</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={dollarPrice}
                      onChangeText={setDollarPrice}
                    />
                  </View>
                </View>

                <View style={styles.resultCard}>
                  <View style={styles.resRow}>
                    <Text style={styles.resVal}>{fmt(calcResults.intrinsicValue)} تومان</Text>
                    <Text style={styles.resLbl}>ارزش ذاتی طلا:</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text
                      style={[
                        styles.resVal,
                        { color: calcResults.bubbleAmount >= 0 ? THEME.red : THEME.green },
                      ]}
                    >
                      {fmt(calcResults.bubbleAmount)} تومان
                    </Text>
                    <Text style={styles.resLbl}>میزان حباب:</Text>
                  </View>
                  <View style={[styles.resRow, styles.resTotalRow]}>
                    <Text
                      style={[
                        styles.resTotalVal,
                        { color: calcResults.bubblePercent > 15 ? THEME.red : THEME.gold },
                      ]}
                    >
                      {calcResults.bubblePercent.toFixed(1)}%
                    </Text>
                    <Text style={styles.resTotalLbl}>درصد حباب از کل قیمت:</Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {activeTab === 'analysis' && (
          <ScrollView style={styles.container}>
            <View style={styles.calcBox}>
              <Text style={styles.analysisTitle}>شاخص ریسک و حباب سکه</Text>
              <View style={styles.gaugeContainer}>
                <View
                  style={[
                    styles.gaugeBar,
                    {
                      width: `${Math.min(Math.max(calcResults.bubblePercent * 2, 5), 100)}%`,
                      backgroundColor: calcResults.bubblePercent > 20 ? THEME.red : THEME.green,
                    },
                  ]}
                />
              </View>
              <Text style={styles.gaugeStatus}>
                {calcResults.bubblePercent > 25
                  ? 'منطقه خطر (حباب به شدت بالا - ریسک خرید بسیار زیاد)'
                  : calcResults.bubblePercent > 12
                  ? 'منطقه تعادل و نوسان عرف بازار'
                  : 'منطقه امن یا حباب منفی (فرصت خرید مناسب)'}
              </Text>

              <View style={styles.analysisCard}>
                <Text style={styles.analysisItem}>
                  • هرچه حباب سکه بالاتر از ۲۰٪ برود، احتمال افت ناگهانی در اصلاح قیمت دلار یا انس بیشتر است.
                </Text>
                <Text style={styles.analysisItem}>
                  • برای پس‌انداز بلندمدت با کمترین حباب، خرید طلای دست‌دوم یا آب‌شده در اولویت است.
                </Text>
              </View>
            </View>
          </ScrollView>
        )}

        {activeTab === 'settings' && (
          <ScrollView style={styles.container}>
            <View style={styles.calcBox}>
              <Text style={styles.settingsHeader}>درباره زَرسَنج</Text>
              <Text style={styles.settingsText}>
                نسخه: 1.0.0{'\n'}
                دستیار هوشمند و جامع محاسبه‌گر تخصصی طلا، سکه، حباب‌سنجی و نرخ‌های زنده بازارهای آزاد و جهانی.
              </Text>
              <TouchableOpacity style={styles.btnSecondary} onPress={fetchRates}>
                <Text style={styles.btnSecondaryText}>بروزرسانی دستی نرخ‌ها</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>

      {/* نوار پیمایش پایین (Bottom Navigation Bar) */}
      <View style={styles.bottomNav}>
        {(['rates', 'calc', 'analysis', 'settings'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={styles.navItem}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.navItemText,
                activeTab === tab && styles.navItemTextActive,
              ]}
            >
              {tab === 'rates'
                ? 'تابلو نرخ‌ها'
                : tab === 'calc'
                ? 'حسابگر'
                : tab === 'analysis'
                ? 'تحلیل حباب'
                : 'تنظیمات'}
            </Text>
            {activeTab === tab && <View style={styles.activeDot} />}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: THEME.gold,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeLive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  dotLive: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.green,
    marginRight: 6,
  },
  badgeText: {
    color: THEME.textMuted,
    fontSize: 11,
  },
  body: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 12,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: THEME.card,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  filterChipActive: {
    backgroundColor: THEME.gold,
    borderColor: THEME.gold,
  },
  filterChipText: {
    color: THEME.textMuted,
    fontSize: 12,
  },
  filterChipTextActive: {
    color: '#000',
    fontWeight: 'bold',
  },
  ratesGrid: {
    flexDirection: 'column',
    gap: 8,
    paddingBottom: 20,
  },
  rateCard: {
    backgroundColor: THEME.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  rateCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rateName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: THEME.text,
  },
  rateUnit: {
    fontSize: 12,
    color: THEME.textMuted,
  },
  rateCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: THEME.gold,
  },
  rateChange: {
    fontSize: 13,
    fontWeight: '600',
  },
  subTabBar: {
    flexDirection: 'row',
    backgroundColor: THEME.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  subTabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  subTabItemActive: {
    backgroundColor: THEME.inputBg,
  },
  subTabText: {
    color: THEME.textMuted,
    fontSize: 13,
  },
  subTabTextActive: {
    color: THEME.gold,
    fontWeight: 'bold',
  },
  calcBox: {
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
  },
  inputLabel: {
    color: THEME.textMuted,
    fontSize: 13,
    marginBottom: 6,
    textAlign: 'right',
  },
  input: {
    backgroundColor: THEME.inputBg,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: THEME.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: THEME.border,
    textAlign: 'right',
  },
  resultCard: {
    backgroundColor: THEME.inputBg,
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  resRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  resLbl: {
    color: THEME.textMuted,
    fontSize: 13,
  },
  resVal: {
    color: THEME.text,
    fontSize: 14,
    fontWeight: '600',
  },
  resTotalRow: {
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    marginTop: 8,
    paddingTop: 10,
  },
  resTotalLbl: {
    color: THEME.gold,
    fontSize: 14,
    fontWeight: 'bold',
  },
  resTotalVal: {
    color: THEME.gold,
    fontSize: 16,
    fontWeight: 'bold',
  },
  hintText: {
    color: THEME.textMuted,
    fontSize: 11,
    marginTop: 8,
    textAlign: 'right',
  },
  coinSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  coinChip: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: THEME.inputBg,
    marginHorizontal: 2,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  coinChipActive: {
    backgroundColor: THEME.gold,
    borderColor: THEME.gold,
  },
  coinChipText: {
    color: THEME.textMuted,
    fontSize: 12,
  },
  coinChipTextActive: {
    color: '#000',
    fontWeight: 'bold',
  },
  analysisTitle: {
    color: THEME.text,
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'right',
    marginBottom: 12,
  },
  gaugeContainer: {
    height: 10,
    backgroundColor: THEME.inputBg,
    borderRadius: 5,
    overflow: 'hidden',
    marginVertical: 10,
  },
  gaugeBar: {
    height: '100%',
  },
  gaugeStatus: {
    color: THEME.goldLight,
    fontSize: 13,
    textAlign: 'right',
    lineHeight: 20,
    marginBottom: 16,
  },
  analysisCard: {
    backgroundColor: THEME.inputBg,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  analysisItem: {
    color: THEME.textMuted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'right',
    marginBottom: 6,
  },
  settingsHeader: {
    color: THEME.gold,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'right',
    marginBottom: 8,
  },
  settingsText: {
    color: THEME.textMuted,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'right',
    marginBottom: 16,
  },
  btnSecondary: {
    backgroundColor: THEME.inputBg,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.gold,
  },
  btnSecondaryText: {
    color: THEME.gold,
    fontWeight: 'bold',
    fontSize: 14,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingVertical: 10,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemText: {
    color: THEME.textMuted,
    fontSize: 12,
  },
  navItemTextActive: {
    color: THEME.gold,
    fontWeight: 'bold',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: THEME.gold,
    marginTop: 4,
  },
});
