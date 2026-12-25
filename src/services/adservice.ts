import { TAPSELL_APP_ID, TAPSELL_ZONES, AD_CONFIG } from '../config/tapsell';
import { Alert, Linking } from 'react-native';

export class AdService {
  private static isInitialized = false;

  static initialize() {
    if (!AD_CONFIG.enabled) return;
    this.isInitialized = true;
    console.log('[Tapsell] Initialized with App ID:', TAPSELL_APP_ID);
  }

  // درخواست و نمایش ویدیو جایزه‌ای
  static showRewardedVideo(onRewardEarned?: () => void) {
    if (!this.isInitialized) this.initialize();

    Alert.alert(
      '🎬 تماشای ویدئو جایزه‌ای تپسل',
      'با تماشای این تبلیغ، تحلیل ویژه بازار و سیگنال طلا برای شما باز خواهد شد.',
      [
        { text: 'انصراف', style: 'cancel' },
        {
          text: 'تماشا و دریافت جایزه',
          onPress: () => {
            // شبیه‌ساز دریافت پاداش تپسل (Zone: 6b2d24acc3e91a3aecf09fee)
            setTimeout(() => {
              Alert.alert('✅ تبریک', 'پاداش تماشای تبلیغ تپسل اعمال شد.');
              if (onRewardEarned) onRewardEarned();
            }, 1200);
          },
        },
      ]
    );
  }

  // بنر استاندارد تپسل (Zone: 6b2d248d137c877570a5b727)
  static handleBannerClick() {
    Linking.openURL('https://tapsell.ir');
  }
}
