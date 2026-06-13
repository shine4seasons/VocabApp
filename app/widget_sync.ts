import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';
import { STORAGE_KEYS } from '../utils/types';

const { WidgetModule } = NativeModules;

/**
 * Sync words to widget based on current language and widget settings
 */
export const syncWordsToWidget = async () => {
  try {
    // Get widget settings
    const settingsData = await AsyncStorage.getItem(STORAGE_KEYS.WIDGET_SETTINGS);
    const settings = settingsData ? JSON.parse(settingsData) : { widgetMode: 'saved' };
    
    // Get current language
    const appSettingsData = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
    const appSettings = appSettingsData ? JSON.parse(appSettingsData) : { language: 'english' };
    const currentLanguage = appSettings.language;
    
    let wordsToSync = [];
    
    // Determine which words to sync based on mode
    if (settings.widgetMode === 'random' && currentLanguage === 'chinese') {
      // Use random HSK words
      const randomWords = await AsyncStorage.getItem('widget_random_words');
      if (randomWords) {
        wordsToSync = JSON.parse(randomWords);
      }
    } else {
      // Use saved words
      const storageKey = currentLanguage === 'english' 
        ? STORAGE_KEYS.ENGLISH_WORDS 
        : STORAGE_KEYS.CHINESE_WORDS;
      
      const saved = await AsyncStorage.getItem(storageKey);
      if (saved) {
        wordsToSync = JSON.parse(saved);
      }
    }
    
    if (!wordsToSync || wordsToSync.length === 0) {
      console.log('⚠️ No words to sync to widget');
      
      // Still call updateWidget to show default message
      if (WidgetModule) {
        WidgetModule.updateWidget('[]', currentLanguage);
      }
      return;
    }

    // Save each word individually for widget-detail screen
    for (const word of wordsToSync) {
      await AsyncStorage.setItem(`word_${word.id}`, JSON.stringify(word));
    }

    if (!WidgetModule) {
      console.log('⚠️ WidgetModule not available (Expo Go environment)');
      console.log('💡 Widget chỉ hoạt động khi build APK/IPA');
      return;
    }

    // Send data to Native Module
    WidgetModule.updateWidget(JSON.stringify(wordsToSync), currentLanguage);
    console.log(`✅ Words synced to widget successfully (${currentLanguage})`);
    console.log(`📊 Synced ${wordsToSync.length} words`);
    
  } catch (error) {
    console.error('❌ Error syncing words to widget:', error);
  }
};

export const syncWidgetSettings = async () => {
  try {
    if (!WidgetModule) {
      console.log('⚠️ WidgetModule not available');
      return;
    }

    const saved = await AsyncStorage.getItem(STORAGE_KEYS.WIDGET_SETTINGS);
    
    if (!saved) {
      console.log('ℹ️ No widget settings found, using defaults');
      WidgetModule.updateWidgetSettings(3, 60);
      await syncWordsToWidget();
      return;
    }

    const settings = JSON.parse(saved);
    WidgetModule.updateWidgetSettings(
      settings.wordCount || 3,
      settings.updateInterval || 60
    );
    
    // Also sync the words
    await syncWordsToWidget();
    
    console.log('✅ Widget settings synced:', settings);
  } catch (error) {
    console.error('❌ Error syncing widget settings:', error);
  }
};

// Helper function to test if WidgetModule is working
export const testWidgetModule = () => {
  if (WidgetModule) {
    console.log('✅ WidgetModule is available!');
    console.log('📱 Widget methods:', Object.keys(WidgetModule));
    return true;
  } else {
    console.log('❌ WidgetModule NOT available');
    console.log('💡 Bạn đang chạy trong Expo Go. Widget chỉ hoạt động khi build APK/IPA');
    return false;
  }
};