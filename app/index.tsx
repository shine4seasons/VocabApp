// app/index.tsx - FIXED VERSION - Reload language when returning

import { Link, useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, Flame, List, Play, Plus, Settings as SettingsIcon, Smartphone, Star, Trophy } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { syncWidgetSettings, syncWordsToWidget } from '../app/widget_sync';
import { getAppSettings, getSavedWords } from '../utils/api';
import { SAMPLE_WORDS } from '../utils/data';
import { ChineseWord, Language, Word } from '../utils/types';

export default function HomePage() {
  const router = useRouter();
  const [words, setWords] = useState<Word[]>([]);
  const [chineseWords, setChineseWords] = useState<ChineseWord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');
  const [isLoading, setIsLoading] = useState(true);

  const checkLanguageSelection = useCallback(async () => {
    try {
      const settings = await getAppSettings();
      if (!settings) {
        router.replace('/language-select');
      } else {
        setCurrentLanguage(settings.language);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error checking language:', error);
      setIsLoading(false);
    }
  }, [router]);

  // NEW: Function to reload language and data
  const reloadLanguageAndData = useCallback(async () => {
    try {
      const settings = await getAppSettings();
      if (settings && settings.language !== currentLanguage) {
        setCurrentLanguage(settings.language);
      }
      await loadData();
    } catch (error) {
      console.error('Error reloading language:', error);
    }
  }, [currentLanguage]);

  useEffect(() => {
    checkLanguageSelection();
  }, [checkLanguageSelection]);

  // FIXED: Reload language every time we come back to this screen
  useFocusEffect(
    useCallback(() => {
      if (!isLoading) {
        reloadLanguageAndData();
      }
    }, [isLoading, reloadLanguageAndData])
  );

  const loadData = async () => {
    try {
      const settings = await getAppSettings();
      if (!settings) return;
      const lang = settings.language;
      if (lang === 'english') {
        const savedWords = await getSavedWords('english');
        if (!savedWords || savedWords.length === 0) {
          await syncWordsToWidget(); // sample words already managed by API if needed
          setWords(SAMPLE_WORDS);
        } else {
          setWords(savedWords as Word[]);
          await syncWordsToWidget();
          await syncWidgetSettings();
        }
        setChineseWords([]);
      } else {
        const savedWords = await getSavedWords('chinese');
        setChineseWords(savedWords as ChineseWord[] || []);
        setWords([]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadLanguageAndData();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Đang tải...</Text>
      </View>
    );
  }

  const totalWords = currentLanguage === 'english' ? words.length : chineseWords.length;
  const masteredWords = currentLanguage === 'english' 
    ? words.filter(w => w.mastery >= 4).length 
    : chineseWords.filter(w => w.mastery >= 4).length;
  const needReview = currentLanguage === 'english'
    ? words.filter(w => w.mastery < 3)
    : chineseWords.filter(w => w.mastery < 3);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
        <ScrollView 
          style={styles.container}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View style={styles.headerBar}>
            <View style={styles.languageIndicator}>
              <Text style={styles.languageEmoji}>
                {currentLanguage === 'english' ? '🇬🇧' : '🇨🇳'}
              </Text>
              <Text style={styles.languageText}>
                {currentLanguage === 'english' ? 'Tiếng Anh' : 'Tiếng Trung'}
              </Text>
            </View>
            <Link href="/settings" asChild>
              <TouchableOpacity style={styles.settingsButton}>
                <SettingsIcon color="#3b82f6" size={24} />
              </TouchableOpacity>
            </Link>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: '#3b82f6' }]}>
              <BookOpen color="#fff" size={32} />
              <Text style={styles.statNumber}>{totalWords}</Text>
              <Text style={styles.statLabel}>Tổng từ</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: '#10b981' }]}>
              <Trophy color="#fff" size={32} />
              <Text style={styles.statNumber}>{masteredWords}</Text>
              <Text style={styles.statLabel}>Đã thuộc</Text>
            </View>

            <View style={[styles.statCard, { backgroundColor: '#f59e0b' }]}>
              <Flame color="#fff" size={32} />
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Chuỗi ngày</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bắt đầu học</Text>
            
            <Link href="/flashcard" asChild>
              <TouchableOpacity style={styles.actionButton}>
                <Play color="#3b82f6" size={32} />
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Flashcard</Text>
                  <Text style={styles.actionDesc}>Ôn tập từ vựng với thẻ học</Text>
                </View>
              </TouchableOpacity>
            </Link>

            <Link href="/quiz" asChild>
              <TouchableOpacity style={styles.actionButton}>
                <Trophy color="#10b981" size={32} />
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Kiểm tra</Text>
                  <Text style={styles.actionDesc}>Thử thách bản thân với quiz</Text>
                </View>
              </TouchableOpacity>
            </Link>

            <Link href="/word-list" asChild>
              <TouchableOpacity style={styles.actionButton}>
                <List color="#8b5cf6" size={32} />
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Danh sách từ</Text>
                  <Text style={styles.actionDesc}>Xem tất cả từ vựng ({totalWords})</Text>
                </View>
              </TouchableOpacity>
            </Link>

            <Link href="/widget-settings" asChild>
              <TouchableOpacity style={styles.actionButton}>
                <Smartphone color="#f59e0b" size={32} />
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Cài đặt Widget</Text>
                  <Text style={styles.actionDesc}>Thêm từ vựng lên màn hình chính</Text>
                </View>
              </TouchableOpacity>
            </Link>

            {currentLanguage === 'english' ? (
              <Link href="/add-word" asChild>
                <TouchableOpacity style={[styles.actionButton, styles.addButton]}>
                  <Plus color="#0a9137" size={32} />
                  <View style={styles.actionContent}>
                    <Text style={[styles.actionTitle, { color: '#0a9137' }]}>Thêm từ mới</Text>
                    <Text style={[styles.actionDesc, { color: '#0a9137', opacity: 0.9 }]}>
                      Mở rộng vốn từ vựng
                    </Text>
                  </View>
                </TouchableOpacity>
              </Link>
            ) : (
              <Link href="/browse-chinese" asChild>
                <TouchableOpacity style={[styles.actionButton, styles.addButton]}>
                  <Plus color="#0a9137" size={32} />
                  <View style={styles.actionContent}>
                    <Text style={[styles.actionTitle, { color: '#0a9137' }]}>Thêm từ HSK</Text>
                    <Text style={[styles.actionDesc, { color: '#0a9137', opacity: 0.9 }]}>
                      Duyệt và thêm từ vựng HSK
                    </Text>
                  </View>
                </TouchableOpacity>
              </Link>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Từ cần ôn tập</Text>
            {needReview.slice(0, 5).map(word => (
              <View key={word.id} style={styles.wordCard}>
                <View style={styles.wordContent}>
                  <Text style={styles.wordEnglish}>
                    {currentLanguage === 'english' 
                      ? (word as Word).definition
                      : (word as ChineseWord).name}
                  </Text>
                  <Text style={styles.wordVietnamese}>
                    {currentLanguage === 'english' 
                      ? (word as Word).definition
                      : (word as ChineseWord).definition}
                  </Text>
                </View>
                <View style={styles.stars}>
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={16}
                      color={i < word.mastery ? '#fbbf24' : '#d1d5db'}
                      fill={i < word.mastery ? '#fbbf24' : 'none'}
                    />
                  ))}
                </View>
              </View>
            ))}
            {needReview.length === 0 && (
              <Text style={styles.emptyText}>Không có từ nào cần ôn tập! 🎉</Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  languageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  languageEmoji: {
    fontSize: 24,
  },
  languageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  settingsButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  statsGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1f2937',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButton: {
    backgroundColor: '#3b82f6',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  actionDesc: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  wordCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  wordContent: {
    flex: 1,
  },
  wordEnglish: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  wordVietnamese: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  stars: {
    flexDirection: 'row',
    gap: 4,
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    padding: 32,
    fontSize: 16,
  },
});