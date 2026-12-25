import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Pressable,
  StatusBar,
  SafeAreaView
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- ابزارهای محاسباتی داخلی (بدون نیاز به فایل جانبی) ---
const toNumber = (val: string | number): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const cleaned = val.toString().replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const fmt = (n: number) => {
  return Math.round(n || 0).toLocaleString('fa-IR');
};

const COINS = {
  emami: { name: 'سکه امامی (طرح جدید)', weight: 8.133, purity: 0.900 },
  bahar: { name: 'سکه بهار آزادی (طرح قدیم)', weight: 8.133, purity: 0.900 },
  nim: { name: 'نیم سکه', weight: 4.066, purity: 0.900 },
  rob: { name: 'ربع سکه', weight: 2.033, purity: 0.900 },
  gerami: { name: 'سکه گرمی', weight: 1.01, purity: 0.900 },
};

type Screen = 'rates' | 'calc' | 'analysis' | 'settings' | 'about';
type CalcTab = 'buy' | 'sell' | 'exchange' | 'bubble' | 'silver';

export default function App() {
  const [screen, setScreen] = useState<Screen>('rates');
  const [calcTab, setCalcTab] = useState<CalcTab>('buy');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('normal');
  const [bioEnabled, setBioEnabled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // نرخ‌های بازار
  const [rates, setRates] = useState({
    ounce: 2650,
    dollar: 700000,
    gram18: 4500000,
    coinEmami: 52000000,
    silverGram: 88000,
    bitcoin: 96000,
    ethereum: 3400,
  });
  const [updatedAt, setUpdatedAt] = useState('در حال دریافت...');
  const [rateSource, setRateSource] = useState('آنلاین (CoinGecko & بازار)');

  // ورودی‌های ماشین حساب طلا
  const [weight, setWeight] = useState('3.5');
  const [wage, setWage] = useState('18'); // درصد اجرت
  const [profit, setProfit] = useState('7'); // سود طلافروش
  const [tax, setTax] = useState('9'); // مالیات بر ارزش افزوده

  // ورودی‌های فروش و تعویض
  const [sellWeight, setSellWeight] = useState('5');
  const [sellCut, setSellCut] = useState('2'); // کسر از هر گرم
  const [newGoldWeight, setNewGoldWeight] = useState('4');

  // حباب سکه
  const [selectedCoin, setSelectedCoin] = useState<keyof typeof COINS>('emami');
  const [coinMarketPrice, setCoinMarketPrice] = useState('52000000');

  // نقره
  const [silverWeight, setSilverWeight] = useState('10');
  const [silverWage, setSilverWage] = useState('15');

  // لود تنظیمات
  useEffect(() => {
    (async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('@zarsanj_theme');
        if (savedTheme !== null) setIsDarkMode(savedTheme === 'dark');
        const savedBio = await AsyncStorage.getItem('@zarsanj_bio');
        if (savedBio !== null) setBioEnabled(savedBio === 'true');
      } catch (e) {
        // نادیده گرفتن خطا
      }
    })();
    fetchRates();
  }, []);

  // دریافت نرخ زنده
  const fetchRates = useCallback(async () => {
    setRefreshing(true);
    try {
      // 1. کریپتو از کوین‌گکو
      const resCrypto = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd'
      );
      if (resCrypto.ok) {
        const data = await resCrypto.json();
        setRates((prev) => ({
          ...prev,
          bitcoin: data.bitcoin?.usd || prev.bitcoin,
          ethereum: data.ethereum?.usd || prev.ethereum,
        }));
      }

      // 2. تلاش برای خواندن نرخ طلا از منبع عمومی جایگزین
      try {
        const goldRes = await fetch('https://api.gold-api.com/price/XAU');
        if (goldRes.ok) {
          const goldData = await goldRes.json();
          if (goldData && goldData.price) {
            setRates((prev) => ({
              ...prev,
              ounce: Math.round(goldData.price),
            }));
          }
        }
      } catch (err) {
        // فال‌بک
      }

      setRateSource(' CoinGecko & GoldApi آنلاین');
      setUpdatedAt(new Date().toLocaleTimeString('fa-IR'));
    } catch (e) {
      setRateSource('داده‌های آفلاین / خطای اتصال');
      setUpdatedAt(new Date().toLocaleTimeString('fa-IR'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  // محاسبات طلا
  const jewelryCalc = useMemo(() => {
    const w = toNumber(weight);
    const gPrice = rates.gram18;
    const rawGold = w * gPrice;
    const wageAmount = rawGold * (toNumber(wage) / 100);
    const goldWithWage = rawGold + wageAmount;
    const profitAmount = goldWithWage * (toNumber(profit) / 100);
    const taxAmount = (wageAmount + profitAmount) * (toNumber(tax) / 100);
    const total = goldWithWage + profitAmount + taxAmount;
    return { rawGold, wageAmount, profitAmount, taxAmount, total };
  }, [weight, wage, profit, tax, rates.gram18]);

  // حباب سکه
  const bubbleCalc = useMemo(() => {
    const c = COINS[selectedCoin];
    const ounce = rates.ounce;
    const dollar = rates.dollar / 10; // تبدیل به تومان
    // فرمول ارزش ذاتی طلای سکه: ((انس * دلار) / 31.1035) * وزن سکه * (عیار سکه / عیار 24)
    const intrinsicValue = ((ounce * dollar) / 31.1034768) * c.weight * (c.purity / 0.999);
    const marketP = toNumber(coinMarketPrice);
    const bubbleAmount = marketP - intrinsicValue;
    const bubblePercent = intrinsicValue > 0 ? (bubbleAmount / intrinsicValue) * 100 : 0;
    return { intrinsicValue, bubbleAmount, bubblePercent };
  }, [selectedCoin, coinMarketPrice, rates.ounce, rates.dollar]);

  // رنگ‌بندی داینامیک
  const theme = isDarkMode
    ? {
        bg: '#0F172A',
        card: '#1E293B',
        cardBorder: '#334155',
        text: '#F8FAFC',
        subText: '#94A3B8',
        gold: '#F59E0B',
        accent: '#38BDF8',
        green: '#10B981',
        red: '#EF4444',
      }
    : {
        bg: '#F8FAFC',
        card: '#FFFFFF',
        cardBorder: '#E2E8F0',
        text: '#0F172A',
        subText: '#64748B',
        gold: '#D97706',
        accent: '#0284C7',
        green: '#059669',
        red: '#DC2626',
      };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* هدر بالایی */}
      <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
        <View style={styles.headerRight}>
          <MaterialCommunityIcons name="scale-balance" size={28} color={theme.gold} />
          <Text style={[styles.headerTitle, { color: theme.text }]}>زرسنج</Text>
        </View>
        <TouchableOpacity
          onPress={() => setIsDarkMode(!isDarkMode)}
          style={[styles.iconButton, { backgroundColor: theme.card }]}
        >
          <MaterialCommunityIcons
            name={isDarkMode ? 'weather-sunny' : 'weather-night'}
            size={22}
            color={theme.gold}
          />
        </TouchableOpacity>
      </View>

      {/* بدنه بر اساس تب انتخابی */}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchRates} />}
      >
        {/* ۱. تب نرخ‌ها */}
        {screen === 'rates' && (
          <View>
            <View style={[styles.infoBanner, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
              <Text style={[styles.infoText, { color: theme.subText }]}>منبع: {rateSource}</Text>
              <Text style={[styles.infoText, { color: theme.subText }]}>بروزرسانی: {updatedAt}</Text>
            </View>

            <View style={styles.grid}>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>طلای ۱۸ عیار (گرم)</Text>
                <Text style={[styles.rateVal, { color: theme.gold }]}>{fmt(rates.gram18)} ت</Text>
              </View>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>انس جهانی طلا</Text>
                <Text style={[styles.rateVal, { color: theme.accent }]}>${fmt(rates.ounce)}</Text>
              </View>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>سکه امامی</Text>
                <Text style={[styles.rateVal, { color: theme.text }]}>{fmt(rates.coinEmami)} ت</Text>
              </View>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>نقره (گرم)</Text>
                <Text style={[styles.rateVal, { color: theme.text }]}>{fmt(rates.silverGram)} ت</Text>
              </View>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>بیت‌کوین (BTC)</Text>
                <Text style={[styles.rateVal, { color: theme.green }]}>${fmt(rates.bitcoin)}</Text>
              </View>
              <View style={[styles.rateCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.rateLabel, { color: theme.subText }]}>اتریوم (ETH)</Text>
                <Text style={[styles.rateVal, { color: theme.green }]}>${fmt(rates.ethereum)}</Text>
              </View>
            </View>

            {/* جایگاه بنر تبلیغاتی تپسل */}
            <View style={[styles.adBox, { backgroundColor: theme.card, borderColor: theme.gold }]}>
              <MaterialCommunityIcons name="bullhorn-outline" size={20} color={theme.gold} />
              <Text style={[styles.adText, { color: theme.text }]}>جایگاه بنر تپسل (آماده نمایش تبلیغات)</Text>
            </View>
          </View>
        )}

        {/* ۲. تب ماشین‌حساب‌ها */}
        {screen === 'calc' && (
          <View>
            {/* زیرتب‌ها */}
            <View style={styles.subTabContainer}>
              {(['buy', 'sell', 'bubble', 'silver'] as CalcTab[]).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setCalcTab(tab)}
                  style={[
                    styles.subTabButton,
                    calcTab === tab && { borderBottomColor: theme.gold, borderBottomWidth: 2 },
                  ]}
                >
                  <Text style={[styles.subTabText, { color: calcTab === tab ? theme.gold : theme.subText }]}>
                    {tab === 'buy' && 'خرید طلا'}
                    {tab === 'sell' && 'فروش'}
                    {tab === 'bubble' && 'حباب سکه'}
                    {tab === 'silver' && 'نقره'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* خرید طلا */}
            {calcTab === 'buy' && (
              <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.formTitle, { color: theme.gold }]}>محاسبه خرید طلا و جواهر</Text>
                <Text style={[styles.inputLabel, { color: theme.subText }]}>وزن (گرم):</Text>
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                  style={[styles.input, { color: theme.text, borderColor: theme.cardBorder }]}
                />
                <Text style={[styles.inputLabel, { color: theme.subText }]}>درصد اجرت ساخت (%):</Text>
                <TextInput
                  value={wage}
                  onChangeText={setWage}
                  keyboardType="numeric"
                  style={[styles.input, { color: theme.text, borderColor: theme.cardBorder }]}
                />
                <Text style={[styles.inputLabel, { color: theme.subText }]}>درصد سود طلافروش (%):</Text>
                <TextInput
                  value={profit}
                  onChangeText={setProfit}
                  keyboardType="numeric"
                  style={[styles.input, { color: theme.text, borderColor: theme.cardBorder }]}
                />

                <View style={[styles.resultBox, { borderTopColor: theme.cardBorder }]}>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>طلای خام:</Text>
                    <Text style={{ color: theme.text }}>{fmt(jewelryCalc.rawGold)} تومان</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>اجرت ساخت:</Text>
                    <Text style={{ color: theme.text }}>{fmt(jewelryCalc.wageAmount)} تومان</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>سود فروشنده:</Text>
                    <Text style={{ color: theme.text }}>{fmt(jewelryCalc.profitAmount)} تومان</Text>
                  </View>
                  <View style={[styles.resRow, { marginTop: 10 }]}>
                    <Text style={[styles.resTotalLabel, { color: theme.gold }]}>مبلغ کل نهایی:</Text>
                    <Text style={[styles.resTotalVal, { color: theme.gold }]}>{fmt(jewelryCalc.total)} تومان</Text>
                  </View>
                </View>
              </View>
            )}

            {/* حباب سکه */}
            {calcTab === 'bubble' && (
              <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.formTitle, { color: theme.gold }]}>محاسبه دقیق حباب انواع سکه</Text>
                <Text style={[styles.inputLabel, { color: theme.subText }]}>قیمت بازار سکه (تومان):</Text>
                <TextInput
                  value={coinMarketPrice}
                  onChangeText={setCoinMarketPrice}
                  keyboardType="numeric"
                  style={[styles.input, { color: theme.text, borderColor: theme.cardBorder }]}
                />

                <View style={[styles.resultBox, { borderTopColor: theme.cardBorder }]}>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>ارزش ذاتی طلا:</Text>
                    <Text style={{ color: theme.text }}>{fmt(bubbleCalc.intrinsicValue)} تومان</Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>میزان حباب:</Text>
                    <Text style={{ color: bubbleCalc.bubbleAmount > 0 ? theme.red : theme.green }}>
                      {fmt(bubbleCalc.bubbleAmount)} تومان
                    </Text>
                  </View>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>درصد حباب:</Text>
                    <Text style={{ color: bubbleCalc.bubbleAmount > 0 ? theme.red : theme.green, fontWeight: 'bold' }}>
                      %{bubbleCalc.bubblePercent.toFixed(1)}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* نقره */}
            {calcTab === 'silver' && (
              <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Text style={[styles.formTitle, { color: theme.gold }]}>محاسبه خرید نقره</Text>
                <Text style={[styles.inputLabel, { color: theme.subText }]}>وزن نقره (گرم):</Text>
                <TextInput
                  value={silverWeight}
                  onChangeText={setSilverWeight}
                  keyboardType="numeric"
                  style={[styles.input, { color: theme.text, borderColor: theme.cardBorder }]}
                />
                <View style={[styles.resultBox, { borderTopColor: theme.cardBorder }]}>
                  <View style={styles.resRow}>
                    <Text style={{ color: theme.subText }}>قیمت کل نقره:</Text>
                    <Text style={[styles.resTotalVal, { color: theme.accent }]}>
                      {fmt(toNumber(silverWeight) * rates.silverGram)} تومان
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ۳. تب تحلیل و شاخص احساسات بازار */}
        {screen === 'analysis' && (
          <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.formTitle, { color: theme.gold }]}>نبض و احساسات بازار طلا</Text>
            <View style={styles.gaugeBox}>
              <MaterialCommunityIcons name="speedometer" size={60} color={theme.gold} />
              <Text style={[styles.gaugeStatus, { color: theme.text }]}>وضعیت: طمع ملایم (فاز احتیاط)</Text>
              <Text style={[styles.gaugeDesc, { color: theme.subText }]}>
                با توجه به اختلاف حباب سکه و نوسانات انس طلا، ورود در پله‌های سنگین دارای ریسک است. توصیه به خرید پله‌ای و میانگین‌کم‌کردن.
              </Text>
            </View>
          </View>
        )}

        {/* ۴. تب تنظیمات */}
        {screen === 'settings' && (
          <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.formTitle, { color: theme.gold }]}>تنظیمات کاربری</Text>
            <View style={styles.settingRow}>
              <Text style={{ color: theme.text }}>حالت تاریک (Dark Mode)</Text>
              <Switch
                value={isDarkMode}
                onValueChange={(val) => {
                  setIsDarkMode(val);
                  AsyncStorage.setItem('@zarsanj_theme', val ? 'dark' : 'light');
                }}
              />
            </View>
            <View style={styles.settingRow}>
              <Text style={{ color: theme.text }}>ورود با اثر انگشت (بیومتریک)</Text>
              <Switch
                value={bioEnabled}
                onValueChange={(val) => {
                  setBioEnabled(val);
                  AsyncStorage.setItem('@zarsanj_bio', val ? 'true' : 'false');
                }}
              />
            </View>
          </View>
        )}

        {/* ۵. تب درباره ما */}
        {screen === 'about' && (
          <View style={[styles.formCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.formTitle, { color: theme.gold }]}>درباره زرسنج</Text>
            <Text style={{ color: theme.text, lineHeight: 24, textAlign: 'right' }}>
              اپلیکیشن زرسنج؛ ابزار جامع، دقیق و هوشمند جهت استعلام آنلاین نرخ طلا، کریپتو، حباب انواع سکه، و انجام محاسبات پیچیده ویترین طلافروشان.
            </Text>
            <Text style={{ color: theme.subText, marginTop: 15, fontSize: 12 }}>نسخه: 1.0.0 (نسخه پایدار React Native 0.76)</Text>
          </View>
        )}
      </ScrollView>

      {/* نوار ناوبری پایین (باتم تب) */}
      <View style={[styles.navBar, { backgroundColor: theme.card, borderTopColor: theme.cardBorder }]}>
        <TouchableOpacity onPress={() => setScreen('rates')} style={styles.navItem}>
          <MaterialCommunityIcons
            name="chart-line"
            size={24}
            color={screen === 'rates' ? theme.gold : theme.subText}
          />
          <Text style={[styles.navText, { color: screen === 'rates' ? theme.gold : theme.subText }]}>نرخ‌ها</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('calc')} style={styles.navItem}>
          <MaterialCommunityIcons
            name="calculator"
            size={24}
            color={screen === 'calc' ? theme.gold : theme.subText}
          />
          <Text style={[styles.navText, { color: screen === 'calc' ? theme.gold : theme.subText }]}>حسابگر</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('analysis')} style={styles.navItem}>
          <MaterialCommunityIcons
            name="trending-up"
            size={24}
            color={screen === 'analysis' ? theme.gold : theme.subText}
          />
          <Text style={[styles.navText, { color: screen === 'analysis' ? theme.gold : theme.subText }]}>تحلیل</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('settings')} style={styles.navItem}>
          <MaterialCommunityIcons
            name="cog-outline"
            size={24}
            color={screen === 'settings' ? theme.gold : theme.subText}
          />
          <Text style={[styles.navText, { color: screen === 'settings' ? theme.gold : theme.subText }]}>تنظیمات</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('about')} style={styles.navItem}>
          <MaterialCommunityIcons
            name="information-outline"
            size={24}
            color={screen === 'about' ? theme.gold : theme.subText}
          />
          <Text style={[styles.navText, { color: screen === 'about' ? theme.gold : theme.subText }]}>درباره</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  iconButton: {
    padding: 8,
    borderRadius: 10,
  },
  content: {
    padding: 16,
    paddingBottom: 80,
  },
  infoBanner: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  rateCard: {
    width: '48%',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  rateLabel: {
    fontSize: 12,
    marginBottom: 6,
  },
  rateVal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  adBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  adText: {
    fontSize: 13,
  },
  subTabContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  subTabButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  subTabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  formCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 14,
    textAlign: 'right',
  },
  inputLabel: {
    fontSize: 12,
    marginBottom: 4,
    textAlign: 'right',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    textAlign: 'right',
  },
  resultBox: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 6,
  },
  resRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  resTotalLabel: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  resTotalVal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  gaugeBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  gaugeStatus: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
  },
  gaugeDesc: {
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    fontSize: 13,
  },
  settingRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  navBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 10,
    marginTop: 2,
  },
});
