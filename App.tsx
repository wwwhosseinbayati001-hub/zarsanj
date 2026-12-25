import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Activity,
  Calculator,
  Coins,
  Gem,
  PieChart,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  RefreshCw,
} from 'lucide-react-native';
import {
  calculateJewelry,
  calculateCoinBubble,
  mithqalToGram18,
  gram18ToMithqal,
  convertKaratPrice,
  fearGreedFromBubble,
  simulateScenario,
  COINS,
  CoinKey,
  toNumber,
} from './src/utils/goldCalculations';
import { TAPSELL } from './src/config/tapsell';

type Tab = 'jewelry' | 'coins' | 'melted' | 'scenario' | 'portfolio';
type Holding = { id: string; label: string; grams: number; buyPrice: number; date: string };

const C = {
  bg: '#0B0D12',
  panel: '#141821',
  panel2: '#1B202B',
  gold: '#E5B95C',
  gold2: '#F3D98C',
  text: '#F7F5EF',
  muted: '#9299A8',
  green: '#59D6A1',
  red: '#FF7D83',
  border: '#262C38',
  purple: '#A995FF',
};

const ARZDIGITAL_API_KEY = 'arz_MscGYLS1Az2lbbZ0f1wqmcx28ByUbbezHcxXE7bx';
const CACHE_KEY_PRICES = 'zarsanj_live_prices';
const CACHE_KEY_HOLDINGS = 'zarsanj_holdings';

const fmt = (n: number, digits = 0) =>
  Number.isFinite(n) ? Math.round(n).toLocaleString('fa-IR', { maximumFractionDigits: digits }) : '۰';

const Field = ({
  label,
  value,
  onChangeText,
  suffix,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  suffix?: string;
  placeholder?: string;
}) => (
  <View style={styles.fieldContainer}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.inputWrap}>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.muted}
      />
      {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
    </View>
  </View>
);

const Card = ({ children, style }: { children: React.ReactNode; style?: any }) => (
  <View style={[styles.card, style]}>{children}</View>
);

const Title = ({ title, sub, icon: Icon }: { title: string; sub?: string; icon?: any }) => (
  <View style={styles.titleWrap}>
    <View style={styles.titleRight}>
      {Icon && (
        <View style={styles.iconCircle}>
          <Icon size={18} color={C.gold} />
        </View>
      )}
      <View>
        <Text style={styles.titleText}>{title}</Text>
        {sub ? <Text style={styles.titleSub}>{sub}</Text> : null}
      </View>
    </View>
  </View>
);

const ResultRow = ({
  label,
  value,
  gold,
  color,
}: {
  label: string;
  value: string;
  gold?: boolean;
  color?: string;
}) => (
  <View style={styles.resultRow}>
    <Text style={styles.resultLabel}>{label}</Text>
    <Text style={[styles.resultValue, gold && styles.goldText, color ? { color } : null]}>
      {value}
    </Text>
  </View>
);

const AdPlaceholder = () => (
  <Card style={styles.adCard}>
    <View style={styles.adBadge}>
      <Text style={styles.adBadgeText}>تبلیغات تپسل</Text>
    </View>
    <Text style={styles.adDesc}>فضای استاندارد بنر نیتیو زرسنج</Text>
  </Card>
);

export default function App() {
  const [tab, setTab] = useState<Tab>('jewelry');

  // Input states
  const [gramPrice, setGramPrice] = useState('3500000');
  const [weight, setWeight] = useState('2');
  const [wage, setWage] = useState('15');
  const [ounce, setOunce] = useState('2650');
  const [dollar, setDollar] = useState('700000');
  const [coinMarket, setCoinMarket] = useState('75000000');
  const [coin, setCoin] = useState<CoinKey>('emami');
  const [minting, setMinting] = useState('0');

  // Melted Tab states
  const [mithqal, setMithqal] = useState('');
  const [gram, setGram] = useState('');
  const [karatPrice, setKaratPrice] = useState('3500000');
  const [fromKarat, setFromKarat] = useState('740');
  const [toKarat, setToKarat] = useState('750');

  // Scenario Tab states
  const [forecastOunce, setForecastOunce] = useState('2800');
  const [forecastDollar, setForecastDollar] = useState('750000');

  // Portfolio states
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [holdingGrams, setHoldingGrams] = useState('1');
  const [holdingPrice, setHoldingPrice] = useState('3500000');
  const [holdingLabel, setHoldingLabel] = useState('طلای ۱۸ عیار');

  // Network & Price Loading states
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('داده آفلاین');

  // Load Holdings from storage
  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem(CACHE_KEY_HOLDINGS);
        if (v) setHoldings(JSON.parse(v));
      } catch (e) {
        console.error('Error loading holdings:', e);
      }
    })();
  }, []);

  // Save Holdings
  useEffect(() => {
    AsyncStorage.setItem(CACHE_KEY_HOLDINGS, JSON.stringify(holdings)).catch(console.error);
  }, [holdings]);

  // Load Cached Live Prices on Startup
  useEffect(() => {
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY_PRICES);
        if (cached) {
          const data = JSON.parse(cached);
          if (data.gramPrice) setGramPrice(String(data.gramPrice));
          if (data.ounce) setOunce(String(data.ounce));
          if (data.dollar) setDollar(String(data.dollar));
          if (data.coinMarket) setCoinMarket(String(data.coinMarket));
          if (data.updatedAt) setLastUpdated(data.updatedAt);
        }
      } catch (err) {
        console.error('Error reading cached prices', err);
      }
    })();
  }, []);

  // Fetch Live Prices from Arzdigital API
  const fetchLivePrices = useCallback(async () => {
    setLoadingPrices(true);
    try {
      const response = await fetch('https://api.arzdigital.com/v1/prices', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${ARZDIGITAL_API_KEY}`,
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`API status: ${response.status}`);
      }

      const res = await response.json();
      const items = res?.data || res;

      let newGram = '';
      let newOunce = '';
      let newDollar = '';
      let newCoin = '';

      if (Array.isArray(items)) {
        items.forEach((item: any) => {
          const slug = item?.slug?.toLowerCase() || item?.key?.toLowerCase();
          const p = item?.price_irr ? Math.round(item.price_irr / 10) : item?.price_toman || item?.price;

          if (slug === 'geram18' || slug === 'gold_18k') newGram = String(p);
          else if (slug === 'ounce' || slug === 'xau') newOunce = String(item?.price_usd || item?.price || 2650);
          else if (slug === 'usd' || slug === 'dollar') newDollar = String(p);
          else if (slug === 'emami' || slug === 'sekeh_emami') newCoin = String(p);
        });
      } else if (typeof items === 'object' && items !== null) {
        if (items.geram18) newGram = String(items.geram18.price_toman || items.geram18.price || items.geram18);
        if (items.ounce) newOunce = String(items.ounce.price_usd || items.ounce.price || items.ounce);
        if (items.usd) newDollar = String(items.usd.price_toman || items.usd.price || items.usd);
        if (items.emami) newCoin = String(items.emami.price_toman || items.emami.price || items.emami);
      }

      const timeStr = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

      if (newGram) setGramPrice(newGram);
      if (newOunce) setOunce(newOunce);
      if (newDollar) setDollar(newDollar);
      if (newCoin) setCoinMarket(newCoin);
      setLastUpdated(`امروز ساعت ${timeStr}`);

      // Cache locally
      await AsyncStorage.setItem(
        CACHE_KEY_PRICES,
        JSON.stringify({
          gramPrice: newGram || gramPrice,
          ounce: newOunce || ounce,
          dollar: newDollar || dollar,
          coinMarket: newCoin || coinMarket,
          updatedAt: `امروز ساعت ${timeStr}`,
        })
      );
    } catch (err: any) {
      console.warn('Live price fetch fallback:', err.message);
      Alert.alert('اطلاع', 'در حال حاضر ارتباط با سرور قیمت‌ها برقرار نشد؛ از آخرین نرخ‌های ذخیره‌شده استفاده می‌شود.');
    } finally {
      setLoadingPrices(false);
    }
  }, [gramPrice, ounce, dollar, coinMarket]);

  // Initial auto-fetch on mount
  useEffect(() => {
    fetchLivePrices();
  }, []);

  // Calculations
  const jewelry = useMemo(
    () =>
      calculateJewelry({
        weightGrams: toNumber(weight),
        gram18Price: toNumber(gramPrice),
        wagePercent: toNumber(wage),
      }),
    [weight, gramPrice, wage]
  );

  const bubble = useMemo(
    () =>
      calculateCoinBubble(
        toNumber(coinMarket),
        toNumber(ounce),
        toNumber(dollar),
        coin,
        toNumber(minting)
      ),
    [coinMarket, ounce, dollar, coin, minting]
  );

  const mood = fearGreedFromBubble(bubble.bubblePercent);
  const scenario = simulateScenario(toNumber(forecastOunce), toNumber(forecastDollar));

  const portfolio = useMemo(() => {
    const totalGrams = holdings.reduce((sum, h) => sum + h.grams, 0);
    const totalCost = holdings.reduce((sum, h) => sum + h.grams * h.buyPrice, 0);
    const currentValue = totalGrams * toNumber(gramPrice);
    const profitLoss = currentValue - totalCost;
    const profitPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;
    return { totalGrams, totalCost, currentValue, profitLoss, profitPercent };
  }, [holdings, gramPrice]);

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'jewelry', label: 'محاسبه', icon: Calculator },
    { key: 'coins', label: 'سکه', icon: Coins },
    { key: 'melted', label: 'آب‌شده', icon: Gem },
    { key: 'scenario', label: 'سناریو', icon: Activity },
    { key: 'portfolio', label: 'سبدبان', icon: PieChart },
  ];

  const addHolding = () => {
    const g = toNumber(holdingGrams);
    const p = toNumber(holdingPrice);
    if (g <= 0 || p <= 0) {
      Alert.alert('خطا', 'لطفاً وزن و قیمت خرید معتبر وارد کنید.');
      return;
    }
    const newH: Holding = {
      id: Date.now().toString(),
      label: holdingLabel.trim() || 'طلای ۱۸ عیار',
      grams: g,
      buyPrice: p,
      date: new Date().toLocaleDateString('fa-IR'),
    };
    setHoldings([newH, ...holdings]);
    setHoldingGrams('1');
  };

  const deleteHolding = (id: string) => {
    Alert.alert('حذف دارایی', 'آیا از حذف این ردیف مطمئن هستید؟', [
      { text: 'انصراف', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => setHoldings(holdings.filter((h) => h.id !== id)),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* Header Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>ز</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>زر‌سنج</Text>
            <Text style={styles.brandSubtitle}>تحلیل و حباب هوشمند طلا</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={fetchLivePrices}
          disabled={loadingPrices}
          style={styles.liveBadge}
          activeOpacity={0.8}
        >
          {loadingPrices ? (
            <ActivityIndicator size="small" color={C.gold} />
          ) : (
            <>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>قیمت زنده</Text>
              <RefreshCw size={12} color={C.gold} style={{ marginRight: 4 }} />
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Main Tab Navigation */}
      <View style={styles.navBar}>
        {tabs.map((t) => {
          const active = tab === t.key;
          const IconComponent = t.icon;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabButton, active && styles.tabButtonActive]}
              onPress={() => setTab(t.key)}
              activeOpacity={0.7}
            >
              <IconComponent size={18} color={active ? C.gold : C.muted} />
              <Text style={[styles.tabButtonText, active && styles.tabButtonTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loadingPrices}
            onRefresh={fetchLivePrices}
            tintColor={C.gold}
            colors={[C.gold]}
          />
        }
      >
        {/* Dynamic Hero Gradient Card */}
        <LinearGradient
          colors={['#1F2430', '#141821']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroHeader}>
            <Text style={styles.heroSub}>پایگاه تحلیل داده زر‌سنج</Text>
            <Sparkles size={18} color={C.gold} />
          </View>
          <Text style={styles.heroMain}>
            {tab === 'jewelry' && 'محاسبه دقیق خرید طلا با فرمول صنف'}
            {tab === 'coins' && 'سنجش حباب سکه و تحلیل شاخص طمع'}
            {tab === 'melted' && 'محاسبات آب‌شده، مثقال و تبدیل عیار'}
            {tab === 'scenario' && 'شبیه‌ساز و پیش‌بینی قیمت آینده'}
            {tab === 'portfolio' && 'سبدبان و مدیریت سرمایه‌گذاری طلا'}
          </Text>

          <View style={styles.heroMetaRow}>
            <View style={styles.heroMetaItem}>
              <Text style={styles.heroMetaLabel}>طلای ۱۸ عیار</Text>
              <Text style={styles.heroMetaVal}>{fmt(toNumber(gramPrice))} ت</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetaItem}>
              <Text style={styles.heroMetaLabel}>انس جهانی</Text>
              <Text style={styles.heroMetaVal}>${fmt(toNumber(ounce))}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetaItem}>
              <Text style={styles.heroMetaLabel}>وضعیت نرخ</Text>
              <Text style={[styles.heroMetaVal, { color: C.green }]}>{lastUpdated}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* TAB 1: JEWELRY CALCULATOR */}
        {tab === 'jewelry' && (
          <View>
            <Card>
              <Title title="مشخصات طلای ویترینی" sub="قیمت، وزن و اجرت ساخت" icon={Calculator} />
              <Field
                label="قیمت هر گرم طلای ۱۸ عیار خام"
                value={gramPrice}
                onChangeText={setGramPrice}
                suffix="تومان"
              />
              <Field
                label="وزن طلا"
                value={weight}
                onChangeText={setWeight}
                suffix="گرم"
                placeholder="مثلاً 2.45"
              />
              <Field
                label="درصد اجرت ساخت طلافروش"
                value={wage}
                onChangeText={setWage}
                suffix="درصد"
                placeholder="مثلاً 15"
              />
            </Card>

            <Card style={styles.resultCard}>
              <Title title="فاکتور نهایی صنف طلا" sub="بر اساس مصوبه رسمی اتحادیه" icon={TrendingUp} />
              <ResultRow label="ارزش طلای خام" value={`${fmt(jewelry.baseValue)} تومان`} />
              <ResultRow label="اجرت ساخت" value={`${fmt(jewelry.wage)} تومان`} />
              <ResultRow label="سود طلافروش (۷٪)" value={`${fmt(jewelry.profit)} تومان`} />
              <ResultRow label="مالیات بر ارزش افزوده (۹٪)" value={`${fmt(jewelry.vat)} تومان`} />
              <View style={styles.hr} />
              <ResultRow
                label="مبلغ قابل پرداخت فاکتور"
                value={`${fmt(jewelry.total)} تومان`}
                gold
              />
            </Card>
          </View>
        )}

        {/* TAB 2: COIN BUBBLE */}
        {tab === 'coins' && (
          <View>
            <Card>
              <Title title="انتخاب نوع مسکوک" sub="سکه بهار آزادی، امامی یا گرمی" icon={Coins} />
              <View style={styles.coinSelectRow}>
                {(Object.keys(COINS) as CoinKey[]).map((k) => (
                  <TouchableOpacity
                    key={k}
                    style={[styles.coinChip, coin === k && styles.coinChipActive]}
                    onPress={() => setCoin(k)}
                  >
                    <Text style={[styles.coinChipText, coin === k && styles.coinChipTextActive]}>
                      {COINS[k].label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Field
                label="قیمت در بازار آزاد"
                value={coinMarket}
                onChangeText={setCoinMarket}
                suffix="تومان"
              />
              <Field
                label="قیمت انس جهانی طلا"
                value={ounce}
                onChangeText={setOunce}
                suffix="دلار"
              />
              <Field
                label="نرخ دلار آزاد بازار"
                value={dollar}
                onChangeText={setDollar}
                suffix="تومان"
              />
              <Field
                label="حق ضرب بانکی (اختیاری)"
                value={minting}
                onChangeText={setMinting}
                suffix="تومان"
              />
            </Card>

            <Card style={styles.resultCard}>
              <Title title="سنجش حباب و ارزش ذاتی" sub="فرمول رسمی بورس و بانک کارگشایی" />
              <ResultRow label="ارزش ذاتی سکه" value={`${fmt(bubble.intrinsicValue)} تومان`} />
              <ResultRow
                label="مبلغ حباب"
                value={`${fmt(Math.abs(bubble.bubbleAmount))} تومان`}
                color={bubble.bubbleAmount > 0 ? C.red : C.green}
              />
              <ResultRow
                label="درصد حباب"
                value={`${bubble.bubblePercent.toFixed(1)}٪`}
                gold
              />
              <View style={styles.hr} />
              <ResultRow
                label="شاخص احساسات و طمع"
                value={`${mood.label} (${mood.score} از ۱۰۰)`}
                color={mood.score > 60 ? C.red : C.green}
              />
            </Card>
          </View>
        )}

        {/* TAB 3: MELTED GOLD */}
        {tab === 'melted' && (
          <View>
            <Card>
              <Title title="تبدیل مثقال به گرم ۱۸ عیار" sub="مبنای مظنه بازار طلای تهران" icon={Gem} />
              <Field
                label="قیمت یک مثقال طلا (مظنه)"
                value={mithqal}
                onChangeText={(t) => {
                  setMithqal(t);
                  const p = toNumber(t);
                  setGram(p > 0 ? String(Math.round(mithqalToGram18(p))) : '');
                }}
                suffix="تومان"
              />
              <Field
                label="معادل یک گرم طلای ۱۸ عیار"
                value={gram}
                onChangeText={(t) => {
                  setGram(t);
                  const p = toNumber(t);
                  setMithqal(p > 0 ? String(Math.round(gram18ToMithqal(p))) : '');
                }}
                suffix="تومان"
              />
            </Card>

            <Card style={styles.resultCard}>
              <Title title="تبدیل عیار به عیار" sub="محاسبه قیمت طلا در عیارهای گوناگون" />
              <Field
                label="قیمت طلای مبدا"
                value={karatPrice}
                onChangeText={setKaratPrice}
                suffix="تومان"
              />
              <View style={styles.row}>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Field label="از عیار" value={fromKarat} onChangeText={setFromKarat} placeholder="740" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="به عیار" value={toKarat} onChangeText={setToKarat} placeholder="750" />
                </View>
              </View>
              <ResultRow
                label={`قیمت با عیار ${toKarat || 'مقصد'}`}
                value={`${fmt(convertKaratPrice(toNumber(karatPrice), toNumber(fromKarat), toNumber(toKarat)))} تومان`}
                gold
              />
            </Card>
          </View>
        )}

        {/* TAB 4: SCENARIO SIMULATOR */}
        {tab === 'scenario' && (
          <View>
            <Card>
              <Title title="شبیه‌ساز قیمت در سناریوهای مختلف" sub="آینده‌نگاری طلا و انواع سکه" icon={Activity} />
              <Field
                label="انس طلا در سناریوی فرضی"
                value={forecastOunce}
                onChangeText={setForecastOunce}
                suffix="دلار"
              />
              <Field
                label="نرخ دلار در سناریوی فرضی"
                value={forecastDollar}
                onChangeText={setForecastDollar}
                suffix="تومان"
              />
            </Card>

            <Card style={styles.resultCard}>
              <Title title="پیش‌بینی ارزش ذاتی مسکوکات" sub="بدون احتساب حباب روانی" />
              <ResultRow
                label="هر گرم طلای ۱۸ عیار فرضی"
                value={`${fmt(scenario.gram18Price)} تومان`}
                gold
              />
              <View style={styles.hr} />
              {(Object.keys(COINS) as CoinKey[]).map((k) => (
                <ResultRow
                  key={k}
                  label={COINS[k].label}
                  value={`${fmt(scenario.coinPrices[k])} تومان`}
                />
              ))}
            </Card>
          </View>
        )}

        {/* TAB 5: PORTFOLIO */}
        {tab === 'portfolio' && (
          <View>
            <Card>
              <Title title="ثبت خرید جدید در سبدبان" sub="ثبت طلا یا مسکوکات شخصی" icon={Plus} />
              <Field label="عنوان دارایی" value={holdingLabel} onChangeText={setHoldingLabel} placeholder="مثلا النگو یا ربع سکه" />
              <Field label="وزن خریداری‌شده" value={holdingGrams} onChangeText={setHoldingGrams} suffix="گرم" />
              <Field label="قیمت خرید تمام‌شده هر گرم" value={holdingPrice} onChangeText={setHoldingPrice} suffix="تومان" />
              <TouchableOpacity style={styles.addButton} onPress={addHolding} activeOpacity={0.8}>
                <Plus size={18} color="#0B0D12" />
                <Text style={styles.addButtonText}>افزودن به سبد دارایی</Text>
              </TouchableOpacity>
            </Card>

            <Card style={styles.resultCard}>
              <Title title="ارزیابی کلی سبدبان" sub="ارزش روز و بازدهی سرمایه" icon={PieChart} />
              <ResultRow label="مجموع وزن طلا" value={`${portfolio.totalGrams.toFixed(2)} گرم`} />
              <ResultRow label="بهای تمام‌شده کل" value={`${fmt(portfolio.totalCost)} تومان`} />
              <ResultRow label="ارزش فعلی سبد به نرخ روز" value={`${fmt(portfolio.currentValue)} تومان`} gold />
              <ResultRow
                label="سود / زیان کل"
                value={`${fmt(Math.abs(portfolio.profitLoss))} تومان (${portfolio.profitPercent.toFixed(1)}٪)`}
                color={portfolio.profitLoss >= 0 ? C.green : C.red}
              />
            </Card>

            {holdings.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.sectionHeaderTitle}>لیست دارایی‌های ثبت‌شده</Text>
                {holdings.map((h) => {
                  const curr = h.grams * toNumber(gramPrice);
                  const cost = h.grams * h.buyPrice;
                  const pl = curr - cost;
                  return (
                    <Card key={h.id} style={styles.holdingItemCard}>
                      <View style={styles.holdingItemHeader}>
                        <Text style={styles.holdingItemTitle}>{h.label}</Text>
                        <TouchableOpacity onPress={() => deleteHolding(h.id)}>
                          <Trash2 size={16} color={C.red} />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.holdingItemMeta}>
                        {h.grams} گرم • خرید: {fmt(h.buyPrice)} ت • تاریخ: {h.date}
                      </Text>
                      <View style={styles.holdingItemFooter}>
                        <Text style={styles.holdingItemVal}>ارزش روز: {fmt(curr)} ت</Text>
                        <Text style={[styles.holdingItemPL, { color: pl >= 0 ? C.green : C.red }]}>
                          {pl >= 0 ? '+' : ''}
                          {fmt(pl)} ت
                        </Text>
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Native Ad Space */}
        <AdPlaceholder />

        {/* Footer Disclaimer */}
        <View style={styles.footerWrap}>
          <Text style={styles.footerText}>
            اپلیکیشن زرسنج صرفاً ابزار محاسباتی و تحلیلی است و پیشنهاد خرید یا فروش سرمایه‌گذاری محسوب نمی‌شود.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, backgroundColor: C.bg },
  scrollContent: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  brandRow: { flexDirection: 'row-reverse', alignItems: 'center' },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  logoBadgeText: { fontSize: 20, fontWeight: 'bold', color: C.bg },
  brandTitle: { fontSize: 18, fontWeight: 'bold', color: C.text, textAlign: 'right' },
  brandSubtitle: { fontSize: 11, color: C.muted, textAlign: 'right' },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.green, marginRight: 6 },
  liveText: { fontSize: 11, color: C.gold, fontWeight: '600' },
  navBar: {
    flexDirection: 'row-reverse',
    backgroundColor: C.panel,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: { borderBottomColor: C.gold },
  tabButtonText: { fontSize: 11, color: C.muted, marginTop: 4, fontWeight: '500' },
  tabButtonTextActive: { color: C.gold, fontWeight: 'bold' },
  heroCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  heroHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroSub: { fontSize: 12, color: C.gold, fontWeight: '600' },
  heroMain: { fontSize: 16, fontWeight: 'bold', color: C.text, textAlign: 'right', marginBottom: 14 },
  heroMetaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  heroMetaItem: { alignItems: 'center' },
  heroMetaLabel: { fontSize: 10, color: C.muted, marginBottom: 2 },
  heroMetaVal: { fontSize: 12, color: C.text, fontWeight: 'bold' },
  heroDivider: { width: 1, height: 20, backgroundColor: C.border },
  card: {
    backgroundColor: C.panel,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  resultCard: { backgroundColor: C.panel2, borderColor: C.border },
  titleWrap: { marginBottom: 14 },
  titleRight: { flexDirection: 'row-reverse', alignItems: 'center' },
  iconCir
