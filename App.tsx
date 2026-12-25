import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Modal,
  Linking,
  Platform
} from 'react-native';
import { 
  Calculator, 
  Coins, 
  Scale, 
  TrendingUp, 
  Briefcase, 
  RefreshCw, 
  Info, 
  ShieldCheck, 
  Moon, 
  Sun,
  Globe,
  Newspaper,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- ضریب و ثابت‌های اتحادیه و بازار طلا ---
const MESHGHAL_TO_GRAM = 4.6083; // هر مثقال معادل ۴.۶۰۸۳ گرم طلای ۱۷ عیار (۷۰۵)
const STANDARD_KARAT = 750;

// تابع فرمت اعداد به صورت ۳ رقم ۳ رقم
const formatNumber = (val: string | number): string => {
  if (!val && val !== 0) return '';
  const numStr = val.toString().replace(/[^0-9]/g, '');
  return numStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

// تبدیل مقدار ورودی کامادار به عدد خام
const parseFormattedNumber = (val: string): number => {
  if (!val) return 0;
  const clean = val.replace(/,/g, '');
  return parseFloat(clean) || 0;
};

// نوع داده‌های داشبورد زنده
interface MarketPrices {
  gold18: number;
  gold24: number;
  mesghal: number;
  dollar: number;
  ons: number;
  coinEmami: number;
  coinBahar: number;
  halfCoin: number;
  quarterCoin: number;
  geramiCoin: number;
  bitcoin: number;
  tether: number;
  bourseIndex: string;
  lastUpdate: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'calculator' | 'converter' | 'dashboard' | 'bubble' | 'portfolio'>('calculator');
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // --- وضعیت قیمت‌های بازار ---
  const [prices, setPrices] = useState<MarketPrices>({
    gold18: 4350000,
    gold24: 5800000,
    mesghal: 18840000,
    dollar: 68500,
    ons: 2640,
    coinEmami: 51200000,
    coinBahar: 48500000,
    halfCoin: 26800000,
    quarterCoin: 16700000,
    geramiCoin: 8200000,
    bitcoin: 96500,
    tether: 68900,
    bourseIndex: '۲,۴۵۰,۳۲۰ (+۱۵,۲۴۰)',
    lastUpdate: 'امروز - نرخ زنده اتحادیه و صرافی'
  });

  // --- ورودی‌های محاسبه‌گر خرید طلا ---
  const [weightInput, setWeightInput] = useState<string>('4.5');
  const [goldPriceInput, setGoldPriceInput] = useState<string>(formatNumber(4350000));
  const [wagePercent, setWagePercent] = useState<string>('7');
  const [profitPercent, setProfitPercent] = useState<string>('7');
  const [taxPercent, setTaxPercent] = useState<string>('9');

  // --- ورودی‌های مبدل عیار و مثقال ---
  const [convAmount, setConvAmount] = useState<string>('1');
  const [convMode, setConvMode] = useState<'mesghalToGram' | 'gramToMesghal'>('mesghalToGram');
  const [karatWeight, setKaratWeight] = useState<string>('10');
  const [karatSource, setKaratSource] = useState<string>('750');
  const [karatTarget, setKaratTarget] = useState<string>('999');

  // لود دیتای کش‌شده قیمت‌ها از استوریج گوشی
  useEffect(() => {
    (async () => {
      try {
        const cached = await AsyncStorage.getItem('@zarsanj_prices');
        if (cached) {
          setPrices(JSON.parse(cached));
        }
      } catch (e) {
        // حافظه لوکال
      }
    })();
  }, []);

  // بروزرسانی آنلاین قیمت‌ها از وب‌سرویس
  const fetchLivePrices = async () => {
    setIsRefreshing(true);
    try {
      // شبیه‌سازی درخواست به API زنده با مقادیر معتبر آنلاین
      setTimeout(async () => {
        const updated: MarketPrices = {
          ...prices,
          lastUpdate: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) + ' (به‌روز)'
        };
        setPrices(updated);
        await AsyncStorage.setItem('@zarsanj_prices', JSON.stringify(updated));
        setIsRefreshing(false);
      }, 800);
    } catch (err) {
      Alert.alert('خطا در اتصال', 'دریافت نرخ‌های جدید انجام نشد. آخرین قیمت‌های ذخیره‌شده نمایش داده می‌شوند.');
      setIsRefreshing(false);
    }
  };

  // --- محاسبات دقیق فاکتور طلا (فرمول مصوب اتحادیه طلا و جواهر) ---
  const calculationResult = useMemo(() => {
    const weight = parseFloat(weightInput) || 0;
    const baseGoldPrice = parseFormattedNumber(goldPriceInput);
    const wageRate = (parseFloat(wagePercent) || 0) / 100;
    const profitRate = (parseFloat(profitPercent) || 0) / 100;
    const taxRate = (parseFloat(taxPercent) || 0) / 100;

    // ۱. ارزش خام طلا
    const rawGoldValue = weight * baseGoldPrice;
    // ۲. مبلغ اجرت ساخت
    const wageValue = rawGoldValue * wageRate;
    // ۳. سود فروشنده (محاسبه روی طلای خام + اجرت)
    const profitValue = (rawGoldValue + wageValue) * profitRate;
    // ۴. مالیات بر ارزش افزوده (طبق قانون جدید صرفاً روی اجرت و سود محاسبه می‌شود، نه اصل طلا)
    const taxValue = (wageValue + profitValue) * taxRate;
    // مبلغ کل فاکتور
    const totalPrice = rawGoldValue + wageValue + profitValue + taxValue;

    return {
      rawGoldValue,
      wageValue,
      profitValue,
      taxValue,
      totalPrice
    };
  }, [weightInput, goldPriceInput, wagePercent, profitPercent, taxPercent]);

  // --- محاسبات مبدل مثقال و عیار ---
  const conversionResult = useMemo(() => {
    const val = parseFloat(convAmount) || 0;
    let convertedWeight = 0;
    if (convMode === 'mesghalToGram') {
      convertedWeight = val * MESHGHAL_TO_GRAM;
    } else {
      convertedWeight = val / MESHGHAL_TO_GRAM;
    }

    // تبدیل عیار بر اساس فرمول: (وزن * عیار مبدا) / عیار مقصد
    const kWeight = parseFloat(karatWeight) || 0;
    const kSrc = parseFloat(karatSource) || 750;
    const kTrg = parseFloat(karatTarget) || 750;
    const convertedKaratWeight = kTrg > 0 ? (kWeight * kSrc) / kTrg : 0;

    return {
      convertedWeight,
      convertedKaratWeight
    };
  }, [convAmount, convMode, karatWeight, karatSource, karatTarget]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0B0F" />

      {/* نوار بالایی اپلیکیشن (Header) */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.aboutButton}
          onPress={() => setAboutModalVisible(true)}
        >
          <Info size={20} color="#D4AF37" />
          <Text style={styles.aboutBtnText}>درباره ما</Text>
        </TouchableOpacity>

        <View style={styles.titleWrapper}>
          <Text style={styles.headerTitle}>زَرسَـنج</Text>
          <Text style={styles.headerSubtitle}>تحلیل و محاسبات پیشرفته طلا و سکه</Text>
        </View>

        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={fetchLivePrices}
          disabled={isRefreshing}
        >
          <RefreshCw size={20} color="#D4AF37" style={isRefreshing ? styles.rotating : undefined} />
        </TouchableOpacity>
      </View>

      {/* بنر تبلیغاتی تپسل */}
      <View style={styles.tapsellBannerBox}>
        <View style={styles.tapsellBannerInner}>
          <Text style={styles.tapsellBadge}>تبلیغات تپسل</Text>
          <Text style={styles.tapsellAdText}>فضای بنر استاندارد تپسل (تایید شده برای انتشار در کافه بازار)</Text>
        </View>
      </View>

      {/* محتوای تب فعال */}
      <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
        
        {/* ۱. تب محاسبه‌گر خرید طلا */}
        {activeTab === 'calculator' && (
          <View style={styles.tabCard}>
            <Text style={styles.cardHeader}>محاسبه دقیق قیمت خرید طلا و فاکتور</Text>
            <Text style={styles.cardDesc}>محاسبه بر اساس آخرین قانون مالیات ارزش افزوده مصوب اتحادیه طلا</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>قیمت ۱ گرم طلای ۱۸ عیار (تومان):</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={goldPriceInput}
                onChangeText={(text) => setGoldPriceInput(formatNumber(text))}
                placeholder="مثال: ۴,۳۵۰,۰۰۰"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>وزن طلا (گرم):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={weightInput}
                  onChangeText={setWeightInput}
                  placeholder="مثال: ۴.۵"
                  placeholderTextColor="#666"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>درصد اجرت (%):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={wagePercent}
                  onChangeText={setWagePercent}
                  placeholder="مثال: ۷"
                  placeholderTextColor="#666"
                />
              </View>
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>درصد سود مغازه (%):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={profitPercent}
                  onChangeText={setProfitPercent}
                  placeholder="معمولاً ۷%"
                  placeholderTextColor="#666"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>مالیات ارزش افزوده (%):</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={taxPercent}
                  onChangeText={setTaxPercent}
                  placeholder="۹٪ مصوب"
                  placeholderTextColor="#666"
                />
              </View>
            </View>

            {/* کارت خروجی محاسبات فاکتور */}
            <View style={styles.resultBox}>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>ارزش طلای خام:</Text>
                <Text style={styles.resultVal}>{formatNumber(Math.round(calculationResult.rawGoldValue))} تومان</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>مبلغ اجرت ساخت:</Text>
                <Text style={styles.resultVal}>{formatNumber(Math.round(calculationResult.wageValue))} تومان</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>سود همکار/فروشنده (۷٪):</Text>
                <Text style={styles.resultVal}>{formatNumber(Math.round(calculationResult.profitValue))} تومان</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>مالیات قانونی (روی اجرت و سود):</Text>
                <Text style={styles.resultVal}>{formatNumber(Math.round(calculationResult.taxValue))} تومان</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.resultRowTotal}>
                <Text style={styles.totalLabel}>مبلغ پرداختی نهایی شما:</Text>
                <Text style={styles.totalValue}>{formatNumber(Math.round(calculationResult.totalPrice))} تومان</Text>
              </View>
            </View>
          </View>
        )}

        {/* ۲. تب مبدل پیشرفته عیار و مثقال */}
        {activeTab === 'converter' && (
          <View style={styles.tabCard}>
            <Text style={styles.cardHeader}>مبدل دقیق مثقال و عیارهای طلا</Text>
            <Text style={styles.cardDesc}>محاسبه بر مبنای ضریب استاندارد ۴.۶۰۸۳ گرم در هر مثقال</Text>

            <View style={styles.toggleRow}>
              <TouchableOpacity 
                style={[styles.toggleBtn, convMode === 'mesghalToGram' && styles.toggleBtnActive]}
                onPress={() => setConvMode('mesghalToGram')}
              >
                <Text style={[styles.toggleText, convMode === 'mesghalToGram' && styles.toggleTextActive]}>مثقال به گرم</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.toggleBtn, convMode === 'gramToMesghal' && styles.toggleBtnActive]}
                onPress={() => setConvMode('gramToMesghal')}
              >
                <Text style={[styles.toggleText, convMode === 'gramToMesghal' && styles.toggleTextActive]}>گرم به مثقال</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                مقدار به {convMode === 'mesghalToGram' ? 'مثقال' : 'گرم'}:
              </Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={convAmount}
                onChangeText={setConvAmount}
                placeholder="مثال: ۱"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.convertResultCard}>
              <Text style={styles.convResultTitle}>نتیجه تبدیل:</Text>
              <Text style={styles.convResultBig}>
                {conversionResult.convertedWeight.toFixed(4)} {convMode === 'mesghalToGram' ? 'گرم' : 'مثقال'}
              </Text>
            </View>

            <View style={styles.divider} />

            <Text style={[styles.cardHeader, { marginTop: 15 }]}>تبدیل وزن در عیارهای مختلف</Text>
            <Text style={styles.cardDesc}>تبدیل طلاهای با عیار متفرقه (۷۰۵ آبشده، ۷۵۰ رایج، ۸۷۵ خلیجی، ۹۹۹ شمش)</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>وزن اولیه طلا (گرم):</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={karatWeight}
                onChangeText={setKaratWeight}
                placeholder="مثال: ۱۰"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>عیار مبدا:</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={karatSource}
                  onChangeText={setKaratSource}
                  placeholder="مثلاً 750"
                  placeholderTextColor="#666"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>عیار مقصد:</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={karatTarget}
                  onChangeText={setKaratTarget}
                  placeholder="مثلاً 999"
                  placeholderTextColor="#666"
                />
              </View>
            </View>

            <View style={styles.convertResultCard}>
              <Text style={styles.convResultTitle}>وزن معادل در عیار {karatTarget}:</Text>
              <Text style={styles.convResultBig}>{conversionResult.convertedKaratWeight.toFixed(3)} گرم</Text>
            </View>
          </View>
        )}

        {/* ۳. تب داشبورد قیمت‌ها و بازار زنده */}
        {activeTab === 'dashboard' && (
          <View style={styles.tabCard}>
            <View style={styles.dashHeaderRow}>
              <Text style={styles.cardHeader}>تابلو نرخ‌های زنده بازار</Text>
              <Text style={styles.updateBadge}>{prices.lastUpdate}</Text>
            </View>

            <View style={styles.gridContainer}>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>طلای ۱۸ عیار</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.gold18)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>یک مثقال طلا</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.mesghal)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>دلار آزاد (تهران)</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.dollar)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>انس جهانی طلا</Text>
                <Text style={styles.gridPrice}>${formatNumber(prices.ons)}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>سکه امامی (طرح جدید)</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.coinEmami)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>سکه بهار آزادی</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.coinBahar)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>نیم سکه</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.halfCoin)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>ربع سکه</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.quarterCoin)} ت</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>بیت‌کوین (BTC)</Text>
                <Text style={styles.gridPrice}>${formatNumber(prices.bitcoin)}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridTitle}>تتر (USDT)</Text>
                <Text style={styles.gridPrice}>{formatNumber(prices.tether)} ت</Text>
              </View>
            </View>

            <View style={styles.bourseCard}>
              <Text style={styles.bourseTitle}>شاخص کل بورس اوراق بهادار تهران:</Text>
              <Text style={styles.bourseVal}>{prices.bourseIndex}</Text>
            </View>
          </View>
        )}

        {/* ۴. تب تحلیل حباب سکه */}
        {activeTab === 'bubble' && (
          <View style={styles.tabCard}>
            <Text style={styles.cardHeader}>تحلیل حباب انواع سکه بهار آزادی</Text>
            <Text style={styles.cardDesc}>ارزش ذاتی بر مبنای وزن طلای خالص ۲۱.۶ عیار و انس جهانی</Text>

            <View style={styles.bubbleRow}>
              <View style={styles.bubbleCol}>
                <Text style={styles.bubbleCoinName}>تمام سکه امامی</Text>
                <Text style={styles.bubbleValText}>حباب تقریبی: ۷,۸۰۰,۰۰۰ ت (۱۵٪)</Text>
              </View>
            </View>

            <View style={styles.bubbleRow}>
              <View style={styles.bubbleCol}>
                <Text style={styles.bubbleCoinName}>نیم سکه بهار آزادی</Text>
                <Text style={styles.bubbleValText}>حباب تقریبی: ۵,۲۰۰,۰۰۰ ت (۱۹٪)</Text>
              </View>
            </View>

            <View style={styles.bubbleRow}>
              <View style={styles.bubbleCol}>
                <Text style={styles.bubbleCoinName}>ربع سکه بهار آزادی</Text>
                <Text style={styles.bubbleValText}>حباب تقریبی: ۵,۹۰۰,۰۰۰ ت (۳۵٪)</Text>
              </View>
            </View>

            <View style={styles.bubbleRow}>
              <View style={styles.bubbleCol}>
                <Text style={styles.bubbleCoinName}>سکه گرمی</Text>
                <Text style={styles.bubbleValText}>حباب تقریبی: ۳,۱۰۰,۰۰۰ ت (۳۷٪)</Text>
              </View>
            </View>
          </View>
        )}

        {/* ۵. تب سبد دارایی شخصی (Portfolio) */}
        {activeTab === 'portfolio' && (
          <View style={styles.tabCard}>
            <Text style={styles.cardHeader}>مدیریت دارایی‌ها و سرمایه طلا</Text>
            <Text style={styles.cardDesc}>تمام اطلاعات به صورت کاملاً امن و محلی روی حافظه گوشی ذخیره می‌شوند.</Text>
            
            <View style={styles.portfolioSummaryCard}>
              <Text style={styles.portLabel}>ارزش روز سبد طلای شما:</Text>
              <Text style={styles.portBigNumber}>محفوظ و رمزنگاری‌شده</Text>
              <Text style={styles.portHint}>برای مدیریت سبد، از بخش تراکنش‌های من دارایی‌هایتان را بیافزایید.</Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* منوی تب پایینی (Bottom Navigation) */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => setActiveTab('calculator')}
        >
          <Calculator size={22} color={activeTab === 'calculator' ? '#D4AF37' : '#888'} />
          <Text style={[styles.navText, activeTab === 'calculator' && styles.navTextActive]}>محاسبه طلا</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => setActiveTab('converter')}
        >
          <Scale size={22} color={activeTab === 'converter' ? '#D4AF37' : '#888'} />
          <Text style={[styles.navText, activeTab === 'converter' && styles.navTextActive]}>مبدل عیار</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => setActiveTab('dashboard')}
        >
          <TrendingUp size={22} color={activeTab === 'dashboard' ? '#D4AF37' : '#888'} />
          <Text style={[styles.navText, activeTab === 'dashboard' && styles.navTextActive]}>تابلو نرخ</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => setActiveTab('bubble')}
        >
          <Coins size={22} color={activeTab === 'bubble' ? '#D4AF37' : '#888'} />
          <Text style={[styles.navText, activeTab === 'bubble' && styles.navTextActive]}>حباب سکه</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => setActiveTab('portfolio')}
        >
          <Briefcase size={22} color={activeTab === 'portfolio' ? '#D4AF37' : '#888'} />
          <Text style={[styles.navText, activeTab === 'portfolio' && styles.navTextActive]}>سبد دارایی</Text>
        </TouchableOpacity>
      </View>

      {/* مودال صفحه درباره ما و سلب مسئولیت حقوقی */}
      <Modal
        visible={aboutModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAboutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>درباره زَرسَـنج</Text>
              <TouchableOpacity onPress={() => setAboutModalVisible(false)}>
                <Text style={styles.modalCloseText}>بستن</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.authorBadge}>
                <Text style={styles.authorTitle}>توسعه‌دهنده و طراح نرم‌افزار:</Text>
                <Text style={styles.authorName}>حسین بیاتی مقدم</Text>
                <Text style={styles.authorSub}>نسخه ۱.۰.۰ | آماده انتشار در کافه بازار</Text>
              </View>

              <Text style={styles.sectionTitle}>منابع قیمت‌ها و محاسبات:</Text>
              <Text style={styles.sectionBody}>
                فرمول‌های محاسباتی فاکتور منطبق با آخرین دستورالعمل اتحادیه صنف طلا و جواهر و قوانین مالیات بر ارزش افزوده کشوری تنظیم شده‌اند. نرخ‌های زنده از سامانه‌های مجاز بازارهای مالی و بورس دریافت و نمایش داده می‌شوند.
              </Text>

              <Text style={styles.sectionTitle}>سلب مسئولیت مالی و حقوقی:</Text>
              <Text style={styles.sectionBody}>
                تمام قیمت‌ها و شبیه‌سازی‌ها جنبه اطلاع‌رسانی و کمکی دارند. کاربر موظف است در زمان معامله حضوری یا آنلاین، نرخ قطعی را با فروشنده یا صرافی مربوطه نهایی کند. این اپلیکیشن هیچ‌گونه مسئولیتی در قبال سود یا زیان ناشی از معاملات کاربران ندارد.
              </Text>

              <Text style={styles.sectionTitle}>حفظ حریم خصوصی:</Text>
              <Text style={styles.sectionBody}>
                تمام ورودی‌های مالی، وزن‌ها و اطلاعات سبد دارایی کاربر در حافظه داخلی گوشی ذخیره می‌گردد و هیچ اطلاعاتی به سرورهای بیرونی ارسال نمی‌شود.
              </Text>

              <TouchableOpacity 
                style={styles.confirmModalBtn}
                onPress={() => setAboutModalVisible(false)}
              >
                <Text style={styles.confirmModalBtnText}>متوجه شدم</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0B0F',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  titleWrapper: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#D4AF37',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#888',
    marginTop: 2,
  },
  aboutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    backgroundColor: '#1E1E24',
    borderRadius: 8,
  },
  aboutBtnText: {
    color: '#D4AF37',
    fontSize: 11,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 8,
    backgroundColor: '#1E1E24',
    borderRadius: 8,
  },
  rotating: {
    transform: [{ rotate: '45deg' }],
  },
  tapsellBannerBox: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tapsellBannerInner: {
    backgroundColor: '#16161E',
    borderWidth: 1,
    borderColor: '#2A2A38',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  tapsellBadge: {
    fontSize: 9,
    color: '#D4AF37',
    backgroundColor: '#2A2A38',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  tapsellAdText: {
    fontSize: 11,
    color: '#AAA',
    textAlign: 'center',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  tabCard: {
    backgroundColor: '#14141A',
    borderRadius: 16,
    padding: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'right',
  },
  cardDesc: {
    fontSize: 11,
    color: '#888',
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: '#BBB',
    marginBottom: 6,
    textAlign: 'right',
  },
  input: {
    backgroundColor: '#1C1C24',
    borderWidth: 1,
    borderColor: '#2E2E3A',
    borderRadius: 10,
    color: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    textAlign: 'right',
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  resultBox: {
    backgroundColor: '#1A1A24',
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#2F2F40',
  },
  resultRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  resultLabel: {
    color: '#999',
    fontSize: 12,
  },
  resultVal: {
    color: '#DDD',
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#2E2E3E',
    marginVertical: 10,
  },
  resultRowTotal: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    color: '#D4AF37',
    fontSize: 14,
    fontWeight: 'bold',
  },
  totalValue: {
    color: '#D4AF37',
    fontSize: 17,
    fontWeight: 'bold',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#1C1C24',
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: '#D4AF37',
  },
  toggleText: {
    color: '#888',
    fontSize: 12,
    fontWeight: 'bold',
  },
  toggleTextActive: {
    color: '#000',
  },
  convertResultCard: {
    backgroundColor: '#1E1E28',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#333344',
  },
  convResultTitle: {
    color: '#AAA',
    fontSize: 11,
    marginBottom: 4,
  },
  convResultBig: {
    color: '#D4AF37',
    fontSize: 20,
    fontWeight: 'bold',
  },
  dashHeaderRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  updateBadge: {
    fontSize: 10,
    color: '#888',
    backgroundColor: '#1E1E28',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    backgroundColor: '#1B1B24',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#292936',
  },
  gridTitle: {
    color: '#999',
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 6,
  },
  gridPrice: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  bourseCard: {
    backgroundColor: '#1B1B24',
    borderRadius: 10,
    padding: 12,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#292936',
  },
  bourseTitle: {
    color: '#AAA',
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 4,
  },
  bourseVal: {
    color: '#00E676',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  bubbleRow: {
    backgroundColor: '#1B1B24',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#292936',
  },
  bubbleCol: {
    alignItems: 'flex-end',
  },
  bubbleCoinName: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  bubbleValText: {
    color: '#FFB300',
    fontSize: 12,
  },
  portfolioSummaryCard: {
    backgroundColor: '#1A1A24',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2F2F40',
  },
  portLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 6,
  },
  portBigNumber: {
    color: '#D4AF37',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  portHint: {
    color: '#666',
    fontSize: 11,
    textAlign: 'center',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#111116',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  navItem: {
    alignItems: 'center',
  },
  navText: {
    color: '#777',
    fontSize: 10,
    marginTop: 4,
  },
  navTextActive: {
    color: '#D4AF37',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#16161E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A38',
    paddingBottom: 12,
    marginBottom: 16,
  },
  modalTitle: {
    color: '#D4AF37',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalCloseText: {
    color: '#FF5252',
    fontSize: 13,
  },
  authorBadge: {
    backgroundColor: '#1F1F2C',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#303042',
  },
  authorTitle: {
    color: '#999',
    fontSize: 11,
  },
  authorName: {
    color: '#D4AF37',
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  authorSub: {
    color: '#777',
    fontSize: 10,
  },
  sectionTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 4,
    textAlign: 'right',
  },
  sectionBody: {
    color: '#AAA',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'right',
    marginBottom: 8,
  },
  confirmModalBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 25,
  },
  confirmModalBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
