// app/widget-settings.tsx - UPDATED: Support for both English and Chinese

import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { Settings as SettingsIcon, Smartphone } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { syncWidgetSettings } from '../app/widget_sync';
import { getAppSettings, getSavedWords, loadChineseWords } from '../utils/api';
import { STORAGE_KEYS } from '../utils/types';

export default function WidgetSettings() {
  const [wordCount, setWordCount] = useState(3);
  const [updateInterval, setUpdateInterval] = useState(60);
  const [widgetMode, setWidgetMode] = useState<'random' | 'saved'>('saved');
  const [selectedHSKLevel, setSelectedHSKLevel] = useState('Tất cả');
  const [currentLanguage, setCurrentLanguage] = useState<'english' | 'chinese'>('english');

  useEffect(() => {
    loadSettings();
    loadCurrentLanguage();
  }, []);

  const loadCurrentLanguage = async () => {
    try {
      const settings = await getAppSettings();
      if (settings) {
        setCurrentLanguage(settings.language);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEYS.WIDGET_SETTINGS);
      if (saved) {
        const settings = JSON.parse(saved);
        setWordCount(settings.wordCount || 3);
        setUpdateInterval(settings.updateInterval || 60);
        setWidgetMode(settings.widgetMode || 'saved');
        setSelectedHSKLevel(settings.selectedHSKLevel || 'Tất cả');
      }
    } catch (error) {
      console.error('Error loading widget settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const settings = {
        wordCount,
        updateInterval,
        widgetMode,
        selectedHSKLevel,
      };
      await AsyncStorage.setItem(STORAGE_KEYS.WIDGET_SETTINGS, JSON.stringify(settings));
      
      // Đồng bộ từ vựng dựa trên mode và language hiện tại
      if (widgetMode === 'saved') {
        // Sync từ đã lưu
        await syncSavedWords();
      } else if (widgetMode === 'random') {
        // Sync từ HSK random (chỉ khi language là chinese)
        if (currentLanguage === 'chinese') {
          await syncRandomHSKWords(selectedHSKLevel);
        } else {
          Alert.alert('Thông báo', 'Chế độ HSK random chỉ áp dụng cho tiếng Trung');
          return;
        }
      }
      
      Alert.alert('Thành công', 'Đã lưu cài đặt widget!');
    } catch (error) {
      console.error('Error saving widget settings:', error);
      Alert.alert('Lỗi', 'Không thể lưu cài đặt');
    }
  };

  const syncSavedWords = async () => {
    try {
      // Lấy từ đã lưu theo language hiện tại
      const words = await getSavedWords(currentLanguage);
      
      if (!words || words.length === 0) {
        Alert.alert('Thông báo', 'Chưa có từ nào được lưu. Vui lòng thêm từ trước!');
        return;
      }
      
      // Lưu vào storage key tương ứng để widget đọc
      const storageKey = currentLanguage === 'english' 
        ? 'saved_english_words' 
        : 'saved_chinese_words';
      
      await AsyncStorage.setItem(storageKey, JSON.stringify(words));
      await syncWidgetSettings();
    } catch (error) {
      console.error('Error syncing saved words:', error);
    }
  };

  const syncRandomHSKWords = async (level: string) => {
    try {
      // Load Chinese words
      const allWords = await loadChineseWords();
      
      // Filter by level
      let filteredWords = level === 'Tất cả' 
        ? allWords 
        : allWords.filter(w => w.level === level);
      
      if (filteredWords.length === 0) {
        Alert.alert('Thông báo', 'Không tìm thấy từ nào cho level này');
        return;
      }
      
      // Shuffle và lấy random words
      const shuffled = [...filteredWords].sort(() => Math.random() - 0.5);
      const selectedWords = shuffled.slice(0, Math.min(50, shuffled.length));
      
      // Lưu vào storage để widget đọc
      await AsyncStorage.setItem('widget_random_words', JSON.stringify(selectedWords));
      await syncWidgetSettings();
      
      console.log(`✅ Synced ${selectedWords.length} random HSK ${level} words to widget`);
    } catch (error) {
      console.error('Error syncing random HSK words:', error);
      Alert.alert('Lỗi', 'Không thể đồng bộ từ HSK');
    }
  };

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Smartphone color="#3b82f6" size={48} />
          <Text style={styles.title}>Cài đặt Widget</Text>
          <Text style={styles.subtitle}>
            Widget sẽ hiển thị từ vựng ngẫu nhiên trên màn hình chính
          </Text>
          <View style={styles.languageBadge}>
            <Text style={styles.languageBadgeText}>
              {currentLanguage === 'english' ? '🇬🇧 Tiếng Anh' : '🇨🇳 Tiếng Trung'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chế độ hiển thị</Text>
          <View style={styles.modeButtons}>
            <TouchableOpacity
              style={[
                styles.modeButton,
                widgetMode === 'saved' && styles.modeButtonActive
              ]}
              onPress={() => setWidgetMode('saved')}
            >
              <Text style={[
                styles.modeButtonText,
                widgetMode === 'saved' && styles.modeButtonTextActive
              ]}>Từ đã lưu</Text>
            </TouchableOpacity>
            
            {currentLanguage === 'chinese' && (
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  widgetMode === 'random' && styles.modeButtonActive
                ]}
                onPress={() => setWidgetMode('random')}
              >
                <Text style={[
                  styles.modeButtonText,
                  widgetMode === 'random' && styles.modeButtonTextActive
                ]}>Từ HSK ngẫu nhiên</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {widgetMode === 'random' && currentLanguage === 'chinese' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Chọn cấp độ HSK</Text>
            <View style={styles.levelButtonsGrid}>
              {['Tất cả', 'HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'].map(level => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.levelButtonSmall,
                    selectedHSKLevel === level && styles.levelButtonSmallActive
                  ]}
                  onPress={() => setSelectedHSKLevel(level)}
                >
                  <Text style={[
                    styles.levelButtonSmallText,
                    selectedHSKLevel === level && styles.levelButtonSmallTextActive
                  ]}>
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Số lượng từ hiển thị</Text>
          <Text style={styles.value}>{wordCount} từ</Text>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={10}
            step={1}
            value={wordCount}
            onValueChange={setWordCount}
            minimumTrackTintColor="#3b82f6"
            maximumTrackTintColor="#d1d5db"
            thumbTintColor="#3b82f6"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>1</Text>
            <Text style={styles.sliderLabel}>10</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tần suất cập nhật</Text>
          <Text style={styles.value}>{updateInterval} phút</Text>
          <Slider
            style={styles.slider}
            minimumValue={0.5}
            maximumValue={360}
            step={0.5}
            value={updateInterval}
            onValueChange={setUpdateInterval}
            minimumTrackTintColor="#3b82f6"
            maximumTrackTintColor="#d1d5db"
            thumbTintColor="#3b82f6"
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>0.5 phút</Text>
            <Text style={styles.sliderLabel}>6 giờ</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={saveSettings}>
          <SettingsIcon color="#fff" size={20} />
          <Text style={styles.saveButtonText}>Lưu cài đặt</Text>
        </TouchableOpacity>

        <View style={styles.instructionSection}>
          <Text style={styles.instructionTitle}>📱 Cách thêm Widget:</Text>
          <View style={styles.instructionSteps}>
            <Text style={styles.instructionStep}>
              🔹 Widget hiện chưa khả dụng trên Expo Go
            </Text>
            <Text style={styles.instructionStep}>
              🔹 Cần build APK/IPA để sử dụng widget
            </Text>
            <Text style={styles.instructionStep}>
              🔹 Sau khi build, nhấn giữ màn hình chính
            </Text>
            <Text style={styles.instructionStep}>
              🔹 Chọn &quot;Widgets&quot; → Tìm &quot;Vocab Master&quot;
            </Text>
            <Text style={styles.instructionStep}>
              🔹 Kéo widget vào màn hình
            </Text>
          </View>
        </View>

        <View style={styles.previewSection}>
          <Text style={styles.previewTitle}>Preview Widget:</Text>
          <View style={styles.widgetPreview}>
            <View style={styles.widgetHeader}>
              <Text style={styles.widgetHeaderText}>📚 Vocab Master</Text>
            </View>
            {[...Array(Math.min(wordCount, 3))].map((_, i) => (
              <View key={i} style={styles.previewWord}>
                <Text style={styles.previewEnglish}>
                  {currentLanguage === 'english' ? `Word ${i + 1}` : `汉字 ${i + 1}`}
                </Text>
                <Text style={styles.previewVietnamese}>Nghĩa tiếng Việt</Text>
              </View>
            ))}
            <Text style={styles.widgetFooter}>Nhấn để mở app</Text>
          </View>
        </View>

        <View style={styles.noteSection}>
          <Text style={styles.noteTitle}>⚠️ Lưu ý:</Text>
          <Text style={styles.noteText}>
            Widget chỉ hoạt động khi build APK (Android) hoặc IPA (iOS). 
            Không hoạt động trên Expo Go.
          </Text>
          <Text style={styles.noteText}>
            Để build APK, chạy: npx expo prebuild && cd android && ./gradlew assembleDebug
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  content: {
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
  languageBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 12,
  },
  languageBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  value: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
    textAlign: 'center',
    marginVertical: 12,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  saveButton: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  instructionSection: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  instructionSteps: {
    gap: 8,
  },
  instructionStep: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  previewSection: {
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  widgetPreview: {
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    padding: 16,
    minHeight: 200,
  },
  widgetHeader: {
    marginBottom: 12,
  },
  widgetHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  previewWord: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  previewEnglish: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  previewVietnamese: {
    fontSize: 12,
    color: '#6b7280',
  },
  widgetFooter: {
    fontSize: 11,
    color: '#fff',
    textAlign: 'center',
    marginTop: 8,
    opacity: 0.8,
  },
  noteSection: {
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400e',
    marginBottom: 8,
  },
  noteText: {
    fontSize: 13,
    color: '#78350f',
    marginBottom: 8,
    lineHeight: 20,
  },
  modeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  modeButtonActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  modeButtonTextActive: {
    color: '#3b82f6',
  },
  levelButtonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelButtonSmall: {
    flex: 0.3,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelButtonSmallActive: {
    borderColor: '#3b82f6',
    backgroundColor: '#3b82f6',
  },
  levelButtonSmallText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  levelButtonSmallTextActive: {
    color: '#fff',
  },
});