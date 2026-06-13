// app/settings.tsx

import { useRouter } from 'expo-router';
import { Check, Globe, Settings as SettingsIcon } from 'lucide-react-native';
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
import { getAppSettings, saveAppSettings } from '../utils/api';
import { Language } from '../utils/types';

export default function Settings() {
  const router = useRouter();
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await getAppSettings();
      if (settings) setCurrentLanguage(settings.language);
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const changeLanguage = async (language: Language) => {
    Alert.alert(
      'Xác nhận đổi ngôn ngữ',
      'Bạn có chắc muốn đổi ngôn ngữ học? Dữ liệu học của từng ngôn ngữ được lưu riêng.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đổi',
          onPress: async () => {
            try {
              await saveAppSettings(language);
              setCurrentLanguage(language);
              Alert.alert('Thành công', 'Đã đổi ngôn ngữ học!', [
                { text: 'OK', onPress: () => router.back() }
              ]);
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể đổi ngôn ngữ');
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <SettingsIcon color="#3b82f6" size={48} />
          <Text style={styles.title}>Cài đặt</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Globe color="#3b82f6" size={24} />
            <Text style={styles.sectionTitle}>Ngôn ngữ học</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.languageOption,
              currentLanguage === 'english' && styles.languageOptionActive
            ]}
            onPress={() => changeLanguage('english')}
          >
            <View style={styles.languageInfo}>
              <Text style={styles.flag}>🇬🇧</Text>
              <View>
                <Text style={styles.languageName}>Tiếng Anh</Text>
                <Text style={styles.languageDesc}>English Vocabulary</Text>
              </View>
            </View>
            {currentLanguage === 'english' && (
              <Check color="#10b981" size={24} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.languageOption,
              currentLanguage === 'chinese' && styles.languageOptionActive
            ]}
            onPress={() => changeLanguage('chinese')}
          >
            <View style={styles.languageInfo}>
              <Text style={styles.flag}>🇨🇳</Text>
              <View>
                <Text style={styles.languageName}>Tiếng Trung</Text>
                <Text style={styles.languageDesc}>HSK Chinese (HSK 1-6)</Text>
              </View>
            </View>
            {currentLanguage === 'chinese' && (
              <Check color="#10b981" size={24} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>ℹ️ Lưu ý:</Text>
          <Text style={styles.infoText}>
            • Dữ liệu học của mỗi ngôn ngữ được lưu riêng biệt
          </Text>
          <Text style={styles.infoText}>
            • Bạn có thể chuyển đổi ngôn ngữ bất cứ lúc nào
          </Text>
          <Text style={styles.infoText}>
            • Tiến độ học của bạn sẽ được giữ nguyên khi quay lại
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
    marginTop: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageOptionActive: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  flag: {
    fontSize: 32,
  },
  languageName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  languageDesc: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 4,
    lineHeight: 20,
  },
});