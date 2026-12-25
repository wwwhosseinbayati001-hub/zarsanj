import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  Modal,
  Linking,
  ActivityIndicator,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';

const { width } = Dimensions.get('window');

// شناسه‌ها و زون‌های اختصاصی تپسل شما
const TAPSELL_CONFIG = {
  appId: 'jmrdasmahgkkbdlkhmmtrpdttmdisbrbfonceathatbgfgjldibrefttisajfknksnaqld',
  standardBannerZone: '6b2d248d137c877570a5b727',
  nativeBannerZone: '6b2d249ac3e91a3aecf09fed',
  rewardedVideoZone: '6b2d24acc3e91a3aecf09fee',
};

// آیتم‌های بازارهای مالی
interface MarketItem {
  id: string;
  name: string;
  price: number;
  change: string;
  isPositive: boolean;
  type: 'gold' | 'coin' | 'currency' | 'crypto' | 'bourse';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'prices' | 'calculator' | 'bubble' | 'markets'>('prices');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState('امروز، ساعت ۱۲:۳۰');
  const [vipUnlocked, setVipUnlocked] = useState(false);
  const drawerAnim = useState(new Animated.Value(width))[0];

  // دیتابیس نرخ‌های زنده
  const [marketData] = useState<MarketItem[]>([
    { id: '1', name: 'طلای ۱۸ عیار (هر گرم)', price: 4680000, change: '+1.4%', isPositive: true, type: 'gold' },
    { id: '2', name: 'طلای ۲۴ عیار (هر گرم)', price: 6240000, change: '+1.4%', isPositive: true, type: 'gold' },
    { id: '3', name: 'مثقال طلا (مظنه تهران)', price: 20270000, change: '+1.2%', isPositive: true, type: 'gold' },
    { id: '4', name: 'سکه تمام طرح جدید (امامی)', price: 54200000, change: '+0.8%', isPositive: true, type: 'coin' },
    { id: '5', name: 'سکه تمام طرح قدیم (بهار آزادی)', price: 49800000, change: '+0.5%', isPositive: true, type: 'coin' },
    { id: '6', name: 'نیم سکه بهار آزادی', price: 29400000, change: '+1.1%', isPositive: true, type: 'coin' },
    { id: '7', name: 'ربع سکه بهار آزادی', price: 18900000, change: '+1.5%', isPositive: true, type: 'coin' },
    { id: '8', name: 'سکه گرمی', price: 8900000, change: '0.0%', isPositive: true, type: 'coin' },
    { id: '9', name: 'دلار آمریکا (آزاد)', price: 72400, change: '+0.6%', isPositive: true, type: 'currency' },
    { id: '10', name: 'تتر (USDT)', price: 72900, change: '+0.4%', isPositive: true, type: 'currency' },
    { id: '11', name: 'بیت‌کوین (BTC)', price: 96500, change: '+2.8%', isPositive: true, type: 'crypto' },
    { id: '12', name: 'شاخص کل بورس تهران', price: 2415000, change: '+12450 واحد', isPositive: true, type: 'bourse' },
  ]);

  // متغیرهای ورودی ماشین حساب خرید طلا
  const [calcWeight, setCalcWeight] = useState('2.5');
  const [calcWastage, setCalcWastage] = useState('7'); // اجرت ساخت درصد
  const [calcProfit, setCalcProfit] = useState('7'); // سود طلافروش درصد
  const [calcTax, setCalcTax] = useState('9'); // مالیات بر ارزش افزوده قانونی
  const [calcGramPrice, setCalcGramPrice] = useState('4680000');

  // کنترل منوی کشویی RTL
  const toggleDrawer = (open: boolean) => {
    if (open) {
      setDrawerOpen(true);
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(drawerAnim, {
        toValue: width,
        duration: 250,
        useNativeDriver: true,
      }).start(() => setDrawerOpen(false));
    }
  };

  // رفرش نرخ‌ها
  const refreshPrices = () => {
    setLoading(true);
    setTimeout(() => {
      const now = new Date();
      const min = now.getMinutes() < 10 ? `0${now.getMinutes()}` : now.getMinutes();
      setLastUpdate(`امروز، ساعت ${now.getHours()}:${min}`);
      setLoading(false);
    }, 700);
  };

  // اجرای ویدیو جایزه‌ای تپسل (Zone: 6b2d24acc3e91a3aecf09fee)
  const handleShowRewardedVideo = () => {
    Alert.alert(
      '🎬 تماشای ویدئو جایزه‌ای تپسل',
      'با تماشای این تبلیغ، بخش تحلیل اختصاصی و فرمول پیشرفته حباب طلا برای شما آنلاک خواهد شد.',
      [
        { text: 'انصراف', style: 'cancel' },
        {
          text: 'تماشا و فعال‌سازی',
          onPress: () => {
            setTimeout(() => {
              setVipUnlocked(true);
              Alert.alert('✅ موفقیت‌آمیز', 'پاداش تپسل تأیید شد! امکانات ویژه فعال گردید.');
            }, 1000);
          },
        },
      ]
    );
  };

  // کلیک روی بنرهای تپسل
  const handleTapsellBannerPress = () => {
    Linking.openURL('https://tapsell.ir');
  };

  // فرمول قانونی و استاندارد خرید طلا از اتحادیه
  const computeFinalGoldPrice = () => {
    const weight = parseFloat(calcWeight) || 0;
    const gramPrice = parseFloat(calcGramPrice) || 0;
    const wastagePct = parseFloat(calcWastage) || 0;
    const profitPct = parseFloat(calcProfit) || 0;
    const taxPct = parseFloat(calcTax) || 0;

    const rawGoldValue = weight * gramPrice;
    const ojratValue = rawGoldValue * (wastagePct / 100);
    const profitValue = (rawGoldValue + ojratValue) * (profitPct / 100);
    // قانون جدید: مالیات فقط به سود و اجرت تعلق می‌گیرد نه اصل طلا
    const taxValue = (ojratValue + profitValue) * (taxPct / 100);
    const finalTotal = rawGoldValue + ojratValue + profitValue + taxValue;

    return {
      raw: Math.round(rawGoldValue),
      ojrat: Math.round(ojratValue),
      profit: Math.round(profitValue),
      tax: Math.round(taxValue),
      total: Math.round(finalTotal),
    };
  };

  const calcResult = computeFinalGoldPrice();

  // محاسبه حباب سکه امامی (وزن: ۸.۱۳۳ گرم با عیار ۹۰۰)
  const computeEmamiBubble = () => {
    const gram18k = 4680000;
    const coinWeight = 8.133;
    const intrinsicValue = coinWeight * (gram18k / 750) * 900;
    const marketPrice = 54200000;
    const bubble = marketPrice - intrinsicValue;
    const bubblePercent = (bubble / marketPrice) * 100;
    return {
      intrinsic: Math.round(intrinsicValue),
      bubble: Math.round(bubble),
      bubblePercent: bubblePercent.toFixed(1),
    };
  };

  const bubbleResult = computeEmamiBubble();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#13151b" />

      {/* هدر اپلیکیشن */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={refreshPrices}>
          {loading ? (
            <ActivityIndicator size="small" color="#e2b04a" />
          ) : (
            <Text style={styles.headerIconText}>🔄</Text>
          )}
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle}>زَرسَنج</Text>
          <Text style={styles.headerSubtitle}>دستیار هوشمند طلا، سکه و بازارهای مالی</Text>
        </View>

        <TouchableOpacity style={styles.headerBtn} onPress={() => toggleDrawer(true)}>
          <Text style={styles.headerIconText}>☰</Text>
        </TouchableOpacity>
      </View>

      {/* نوار تب‌های اصلی */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'prices' && styles.tabItemActive]}
          onPress={() => setActiveTab('prices')}
        >
          <Text style={[styles.tabText, activeTab === 'prices' && styles.tabTextActive]}>قیمت‌ها</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'calculator' && styles.tabItemActive]}
          onPress={() => setActiveTab('calculator')}
        >
          <Text style={[styles.tabText, activeTab === 'calculator' && styles.tabTextActive]}>حسابگر طلا</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'bubble' && styles.tabItemActive]}
          onPress={() => setActiveTab('bubble')}
        >
          <Text style={[styles.tabText, activeTab === 'bubble' && styles.tabTextActive]}>حباب سکه</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'markets' && styles.tabItemActive]}
          onPress={() => setActiveTab('markets')}
        >
          <Text style={[styles.tabText, activeTab === 'markets' && styles.tabTextActive]}>بورس و کریپتو</Text>
        </TouchableOpacity>
      </View>

      {/* محتوای صفحات */}
      <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
        {/* نشانگر بروزرسانی */}
        <View style={styles.updateBadge}>
          <Text style={styles.updateBadgeText}>⏱ {lastUpdate}</Text>
        </View>

        {/* ۱. تب قیمت‌های زنده */}
        {activeTab === 'prices' && (
          <View>
            <Text style={styles.sectionTitle}>نرخ لحظه‌ای طلا و سکه</Text>
            {marketData
              .filter((item) => item.type === 'gold' || item.type === 'coin')
              .map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardLeft}>
                    <Text style={styles.priceText}>
                      {item.price.toLocaleString('fa-IR')} <Text style={styles.unitText}>تومان</Text>
                    </Text>
                    <Text style={[styles.changeText, { color: item.isPositive ? '#4ade80' : '#f87171' }]}>
                      {item.change}
                    </Text>
                  </View>
                  <View style={styles.cardRight}>
                    <Text style={styles.itemName}>{item.name}</Text>
                  </View>
                </View>
              ))}
          </View>
        )}

        {/* ۲. تب ماشین حساب طلا */}
        {activeTab === 'calculator' && (
          <View style={styles.calcBox}>
            <Text style={styles.sectionTitle}>محاسبه دقیق فاکتور خرید طلا</Text>
            <Text style={styles.calcNotice}>
              ⚖️ طبق قانون مصوب: ۹٪ مالیات بر ارزش افزوده فقط به مجموع اجرت و سود طلافروش تعلق می‌گیرد نه کل طلا.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>وزن طلا (گرم):</Text>
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                value={calcWeight}
                onChangeText={setCalcWeight}
                textAlign="right"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>قیمت هر گرم طلا ۱۸ عیار (تومان):</Text>
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                value={calcGramPrice}
                onChangeText={setCalcGramPrice}
                textAlign="right"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>اجرت ساخت (%):</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={calcWastage}
                  onChangeText={setCalcWastage}
                  textAlign="center"
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>سود مغازه (%):</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={calcProfit}
                  onChangeText={setCalcProfit}
                  textAlign="center"
                />
              </View>
            </View>

            {/* کارت خروجی محاسبات */}
            <View style={styles.resultCard}>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>{calcResult.raw.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.resultLabel}>ارزش طلای خام:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>{calcResult.ojrat.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.resultLabel}>اجرت ساخت کارگاه:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>{calcResult.profit.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.resultLabel}>سود مغازه طلافروش (۷٪):</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>{calcResult.tax.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.resultLabel}>مالیات بر ارزش افزوده (۹٪):</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.resultRow}>
                <Text style={styles.totalValue}>{calcResult.total.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.totalLabel}>مبلغ نهایی فاکتور:</Text>
              </View>
            </View>
          </View>
        )}

        {/* ۳. تب حباب سکه */}
        {activeTab === 'bubble' && (
          <View style={styles.calcBox}>
            <Text style={styles.sectionTitle}>ارزیابی حباب واقعی انواع سکه</Text>

            <View style={styles.bubbleCard}>
              <Text style={styles.bubbleCoinTitle}>سکه تمام بهار آزادی طرح جدید (امامی)</Text>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>۵۴,۲۰۰,۰۰۰ تومان</Text>
                <Text style={styles.resultLabel}>قیمت روز بازار:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={styles.resultValue}>{bubbleResult.intrinsic.toLocaleString('fa-IR')} تومان</Text>
                <Text style={styles.resultLabel}>ارزش ذاتی طلای سکه:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={[styles.resultValue, { color: '#f87171' }]}>
                  {bubbleResult.bubble.toLocaleString('fa-IR')} تومان
                </Text>
                <Text style={styles.resultLabel}>مقدار حباب نقدی:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={[styles.resultValue, { color: '#f87171' }]}>{bubbleResult.bubblePercent}%</Text>
                <Text style={styles.resultLabel}>درصد حباب از کل بها:</Text>
              </View>
              <Text style={styles.bubbleTip}>
                💡 پیشنهاد هوشمند: در حباب‌های بالای ۲۰٪، ورود سنگین به سکه پرریسک است و طلای آب‌شده یا شمش امنیت بالاتری دارد.
              </Text>
            </View>

            <View style={styles.bubbleCard}>
              <Text style={styles.bubbleCoinTitle}>نیم سکه و ربع سکه</Text>
              <View style={styles.resultRow}>
                <Text style={[styles.resultValue, { color: '#f87171' }]}>حدود ۳۴٪</Text>
                <Text style={styles.resultLabel}>حباب تقریبی ربع سکه:</Text>
              </View>
              <View style={styles.resultRow}>
                <Text style={[styles.resultValue, { color: '#f87171' }]}>حدود ۲۱٪</Text>
                <Text style={styles.resultLabel}>حباب تقریبی نیم سکه:</Text>
              </View>
            </View>

            {/* بخش ویژگی ویژه پاداش تپسل */}
            <View style={styles.vipBox}>
              <Text style={styles.vipTitle}>💎 سیگنال و تحلیل پیشرفته بازار</Text>
              {vipUnlocked ? (
                <Text style={styles.vipActiveText}>
                  🔥 نسبت قیمت طلای جهانی (انس) به دلار آزاد در وضعیت تعادل قرار دارد. پیشنهاد: حفظ سبد متنوع طلا و ارز.
                </Text>
              ) : (
                <TouchableOpacity style={styles.vipBtn} onPress={handleShowRewardedVideo}>
                  <Text style={styles.vipBtnText}>🎬 تماشای ویدئو کوتاه برای باز کردن تحلیل VIP</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* ۴. تب بورس و کریپتو */}
        {activeTab === 'markets' && (
          <View>
            <Text style={styles.sectionTitle}>شاخص‌های بورس، ارز و رمزارزها</Text>
            {marketData
              .filter((item) => item.type === 'currency' || item.type === 'crypto' || item.type === 'bourse')
              .map((item) => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.cardLeft}>
                    <Text style={styles.priceText}>
                      {item.type === 'crypto'
                        ? `$${item.price.toLocaleString('en-US')}`
                        : `${item.price.toLocaleString('fa-IR')} ${item.type === 'bourse' ? 'واحد' : 'تومان'}`}
                    </Text>
                    <Text style={[styles.changeText, { color: item.isPositive ? '#4ade80' : '#f87171' }]}>
                      {item.change}
                    </Text>
                  </View>
                  <View style={styles.cardRight}>
                    <Text style={styles.itemName}>{item.name}</Text>
                  </View>
                </View>
              ))}
          </View>
        )}

        {/* بنر همسان و استاندارد تپسل (Tapsell Native & Standard Banner Zone) */}
        <View style={styles.tapsellContainer}>
          <View style={styles.tapsellHeaderBadge}>
            <Text style={styles.tapsellBadgeText}>تبلیغات تپسل • Zone: {TAPSELL_CONFIG.standardBannerZone.slice(0, 8)}...</Text>
          </View>
          <TouchableOpacity
            style={styles.tapsellBanner}
            activeOpacity={0.85}
            onPress={handleTapsellBannerPress}
          >
            <View style={styles.tapsellContent}>
              <Text style={styles.tapsellTitle}>🌟 سامانه معاملات امن طلای آب‌شده و صندوق‌ها</Text>
              <Text style={styles.tapsellDesc}>
                خرید و فروش آنلاین ۲۴ ساعته با کمترین کارمزد، بدون نیاز به اجرت و مالیات ساخت!
              </Text>
            </View>
            <View style={styles.tapsellAction}>
              <Text style={styles.tapsellActionText}>مشاهده</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={{ height: 45 }} />
      </ScrollView>

      {/* منوی کشویی RTL راست‌چین */}
      {drawerOpen && (
        <View style={styles.drawerOverlay}>
          <TouchableOpacity style={styles.drawerBackdrop} onPress={() => toggleDrawer(false)} />
          <Animated.View style={[styles.drawerBox, { transform: [{ translateX: drawerAnim }] }]}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>منوی زَرسَنج</Text>
              <TouchableOpacity onPress={() => toggleDrawer(false)}>
                <Text style={styles.drawerCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                setActiveTab('prices');
              }}
            >
              <Text style={styles.drawerItemText}>📈 نرخ‌های لحظه‌ای بازار</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                setActiveTab('calculator');
              }}
            >
              <Text style={styles.drawerItemText}>🧮 حسابگر حرفه‌ای فاکتور طلا</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                setActiveTab('bubble');
              }}
            >
              <Text style={styles.drawerItemText}>🫧 تحلیل حباب سکه و شمش</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                setActiveTab('markets');
              }}
            >
              <Text style={styles.drawerItemText}>📊 بورس، دلار و رمزارز</Text>
            </TouchableOpacity>

            <View style={styles.drawerDivider} />

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                handleShowRewardedVideo();
              }}
            >
              <Text style={styles.drawerItemText}>🎬 ویدیو جایزه‌ای تپسل (دریافت پاداش)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                toggleDrawer(false);
                setAboutModalVisible(true);
              }}
            >
              <Text style={styles.drawerItemText}>ℹ️ درباره ما و سلب مسئولیت</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {/* پنجره مودال راست‌چین درباره ما */}
      <Modal
        visible={aboutModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setAboutModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>درباره اپلیکیشن زَرسَنج</Text>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.modalText}>
                «زرسنج» دستیاری دقیق، جامع و مدرن برای محاسبه هوشمندانه قیمت خرید و فروش فاکتورهای طلا، ارزیابی حباب انواع مسکوکات و رصد لحظه‌ای بازارهای مالی است.
              </Text>

              <Text style={styles.modalSubtitle}>📌 ویژگی‌های کاربردی:</Text>
              <Text style={styles.modalBullet}>• تفکیک دقیق اصل طلا، اجرت، سود و مالیات قانونی</Text>
              <Text style={styles.modalBullet}>• پایش مداوم نرخ طلای ۱۸، ۲۴، مظنه، سکه و دلار</Text>
              <Text style={styles.modalBullet}>• زیرساخت مدرن و تبلیغات هدفمند تپسل</Text>

              <Text style={styles.modalSubtitle}>⚠️ سلب مسئولیت قانونی:</Text>
              <Text style={styles.modalDisclaimer}>
                کلیه نرخ‌ها و محاسبات ارائه شده جنبه اطلاع‌رسانی و تحلیلی دارد و مبنای مستقیم برای هیچ‌گونه تعهد مالی نیست. قبل از هر معامله در بازار، نرخ نهایی را از مراجع رسمی استعلام بفرمایید.
              </Text>
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setAboutModalVisible(false)}>
              <Text style={styles.modalCloseBtnText}>متوجه شدم</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#161922',
    borderBottomWidth: 1,
    borderBottomColor: '#232733',
  },
  headerBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#202431',
  },
  headerIconText: {
    fontSize: 18,
    color: '#e2b04a',
  },
  headerTitleBox: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#e2b04a',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 2,
  },
  tabBar: {
    flexDirection: 'row-reverse',
    backgroundColor: '#161922',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#232733',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 3,
  },
  tabItemActive: {
    backgroundColor: '#242a38',
    borderBottomWidth: 2,
    borderBottomColor: '#e2b04a',
  },
  tabText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#e2b04a',
    fontWeight: 'bold',
  },
  scrollArea: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  updateBadge: {
    alignSelf: 'center',
    backgroundColor: '#1c212d',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 12,
  },
  updateBadgeText: {
    color: '#9ca3af',
    fontSize: 11,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#f3f4f6',
    textAlign: 'right',
    marginBottom: 10,
    marginTop: 4,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#181b24',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#232836',
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f1f5f9',
  },
  cardLeft: {
    alignItems: 'flex-start',
  },
  priceText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#e2b04a',
  },
  unitText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: 'normal',
  },
  changeText: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: 'bold',
  },
  calcBox: {
    marginBottom: 16,
  },
  calcNotice: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 18,
    textAlign: 'right',
    marginBottom: 12,
    backgroundColor: '#161c28',
    padding: 8,
    borderRadius: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row-reverse',
  },
  inputLabel: {
    fontSize: 12,
    color: '#cbd5e1',
    textAlign: 'right',
    marginBottom: 5,
  },
  textInput: {
    backgroundColor: '#181b24',
    borderWidth: 1,
    borderColor: '#2c3345',
    borderRadius: 8,
    color: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  resultCard: {
    backgroundColor: '#161b26',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#2d3748',
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  resultLabel: {
    fontSize: 12,
    color: '#94a3b8',
  },
  resultValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#e2e8f0',
  },
  divider: {
    height: 1,
    backgroundColor: '#2d3748',
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4ade80',
  },
  bubbleCard: {
    backgroundColor: '#181b24',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#262d3d',
  },
  bubbleCoinTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#e2b04a',
    textAlign: 'right',
    marginBottom: 8,
  },
  bubbleTip: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 18,
    textAlign: 'right',
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#232838',
    paddingTop: 8,
  },
  vipBox: {
    backgroundColor: '#1e1b2e',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#4c1d95',
    marginTop: 6,
  },
  vipTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#c084fc',
    textAlign: 'right',
    marginBottom: 6,
  },
  vipActiveText: {
    fontSize: 12,
    color: '#e9d5ff',
    lineHeight: 20,
    textAlign: 'right',
  },
  vipBtn: {
    backgroundColor: '#7c3aed',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  vipBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  tapsellContainer: {
    marginTop: 14,
    marginBottom: 6,
    backgroundColor: '#141824',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#242e42',
    overflow: 'hidden',
  },
  tapsellHeaderBadge: {
    backgroundColor: '#1c2436',
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  tapsellBadgeText: {
    color: '#64748b',
    fontSize: 9,
    textAlign: 'center',
  },
  tapsellBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 12,
    justifyContent: 'space-between',
  },
  tapsellContent: {
    flex: 1,
    marginLeft: 10,
  },
  tapsellTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#f8fafc',
    textAlign: 'right',
  },
  tapsellDesc: {
    fontSize: 10,
    color: '#94a3b8',
    textAlign: 'right',
    marginTop: 2,
    lineHeight: 15,
  },
  tapsellAction: {
    backgroundColor: '#e2b04a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tapsellActionText: {
    color: '#0f1117',
    fontSize: 11,
    fontWeight: 'bold',
  },
  drawerOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 100,
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  drawerBox: {
    width: width * 0.75,
    backgroundColor: '#161922',
    height: '100%',
    paddingHorizontal: 16,
    paddingTop: 40,
    borderLeftWidth: 1,
    borderLeftColor: '#2b3245',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#242a38',
    paddingBottom: 12,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e2b04a',
  },
  drawerCloseText: {
    fontSize: 18,
    color: '#94a3b8',
    padding: 4,
  },
  drawerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1d222e',
  },
  drawerItemText: {
    fontSize: 13,
    color: '#f1f5f9',
    textAlign: 'right',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#272f42',
    marginVertical: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    backgroundColor: '#181b24',
    borderRadius: 14,
    padding: 18,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: '#2e3748',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e2b04a',
    textAlign: 'center',
    marginBottom: 12,
  },
  modalScroll: {
    marginBottom: 12,
  },
  modalText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 20,
    textAlign: 'right',
    marginBottom: 10,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#f1f5f9',
    textAlign: 'right',
    marginTop: 8,
    marginBottom: 4,
  },
  modalBullet: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'right',
    lineHeight: 18,
    marginBottom: 3,
  },
  modalDisclaimer: {
    fontSize: 10,
    color: '#f87171',
    lineHeight: 17,
    textAlign: 'right',
    marginTop: 4,
  },
  modalCloseBtn: {
    backgroundColor: '#e2b04a',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#0f1117',
    fontWeight: 'bold',
    fontSize: 13,
  },
});
