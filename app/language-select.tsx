// app/language-select.tsx

import { useRouter } from 'expo-router';
import { BookOpen, Globe } from 'lucide-react-native';
import React from 'react';
import {
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveAppSettings } from '../utils/api';
import { Language } from '../utils/types';

export default function LanguageSelect() {
  const router = useRouter();

  const selectLanguage = async (language: Language) => {
    try {
      await saveAppSettings(language);
      router.replace('/');
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <Globe color="#3b82f6" size={80} />
      <Text style={styles.title}>Chọn ngôn ngữ học</Text>
      <Text style={styles.subtitle}>Bạn muốn học ngôn ngữ nào?</Text>

      <View style={styles.languageButtons}>
        <TouchableOpacity
          style={styles.languageCard}
          onPress={() => selectLanguage('english')}
        >
          <Text style={styles.flag}>🇬🇧</Text>
          <Text style={styles.languageName}>Tiếng Anh</Text>
          <Text style={styles.languageDesc}>English Vocabulary</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.languageCard}
          onPress={() => selectLanguage('chinese')}
        >
          <Text style={styles.flag}>🇨🇳</Text>
          <Text style={styles.languageName}>Tiếng Trung</Text>
          <Text style={styles.languageDesc}>HSK Chinese</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoBox}>
        <BookOpen color="#3b82f6" size={20} />
        <Text style={styles.infoText}>
          Bạn có thể thay đổi ngôn ngữ sau trong cài đặt
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 24,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 48,
  },
  languageButtons: {
    width: '100%',
    gap: 16,
  },
  languageCard: {
    backgroundColor: '#fff',
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  flag: {
    fontSize: 48,
    marginBottom: 12,
  },
  languageName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  languageDesc: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    padding: 16,
    borderRadius: 12,
    marginTop: 48,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1f2937',
  },
});