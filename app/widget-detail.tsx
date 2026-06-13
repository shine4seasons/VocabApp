// app/widget-detail.tsx - UPDATED: Support multiple words with swipe navigation

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Volume2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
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
import { saveWord as apiSaveWord, getAppSettings, getSavedWords } from '../utils/api';
import { Language, STORAGE_KEYS, Word } from '../utils/types';

export default function WidgetDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // Parse wordIds (comma-separated string)
  const rawWordIds = params.wordIds as string | string[] | undefined;
  const wordIdsString = Array.isArray(rawWordIds) ? rawWordIds[0] : (rawWordIds ?? '');
  const wordIds = wordIdsString.split(',').filter(id => id.length > 0);
  
  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savedWordIds, setSavedWordIds] = useState<Set<string>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');

  const loadLanguage = useCallback(async () => {
    try {
      const settings = await getAppSettings();
      if (settings) {
        setCurrentLanguage(settings.language);
      }
    } catch {
      // Handle error silently
    }
  }, []);

  const checkSavedWords = useCallback(async (wordsToCheck: Word[]) => {
    try {
      const saved = await getSavedWords(currentLanguage);
      const savedIds = new Set(saved.map(w => w.id));
      setSavedWordIds(savedIds);
    } catch {
      // Handle error silently
    }
  }, [currentLanguage]);

  const loadWords = useCallback(async () => {
    try {
      if (wordIds.length === 0) return;
      
      const loadedWords: Word[] = [];
      
      for (const wordId of wordIds) {
        const wordData = await AsyncStorage.getItem(`word_${wordId}`);
        if (wordData) {
          loadedWords.push(JSON.parse(wordData));
        }
      }
      
      setWords(loadedWords);
      await checkSavedWords(loadedWords);
    } catch {
      // Handle error silently
    }
  }, [wordIds, currentLanguage, checkSavedWords]);

  useEffect(() => {
    loadWords();
    loadLanguage();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [loadWords, loadLanguage, sound]);

  const playAudio = async () => {
    const word = words[currentIndex];
    if (!word) return;

    try {
      if (isPlaying && sound) {
        await sound.stopAsync();
        setIsPlaying(false);
        return;
      }

      if (word.audioUrl) {
        if (sound) {
          await sound.unloadAsync();
        }

        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });

        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: word.audioUrl }
        );
        setSound(newSound);
        setIsPlaying(true);
        await newSound.playAsync();
        
        newSound.setOnPlaybackStatusUpdate((status) => {
          if (!status.isLoaded) return;
          if (status.didJustFinish) {
            setIsPlaying(false);
          }
        });
      } else {
        Alert.alert('Thông báo', 'Từ này không có audio');
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể phát âm thanh');
      setIsPlaying(false);
    }
  };

  const toggleSaveWord = async () => {
    const word = words[currentIndex];
    if (!word) return;

    try {
      const isSaved = savedWordIds.has(word.id);
      
      if (isSaved) {
        // Remove from saved
        const saved = await getSavedWords(currentLanguage);
        const filtered = saved.filter(w => w.id !== word.id);
        
        const storageKey = currentLanguage === 'english' 
          ? STORAGE_KEYS.ENGLISH_WORDS 
          : STORAGE_KEYS.CHINESE_WORDS;
        
        await AsyncStorage.setItem(storageKey, JSON.stringify(filtered));
        
        const newSavedIds = new Set(savedWordIds);
        newSavedIds.delete(word.id);
        setSavedWordIds(newSavedIds);
        
        Alert.alert('Thành công', 'Đã xóa từ khỏi danh sách');
      } else {
        // Add to saved
        await apiSaveWord(word, currentLanguage);
        
        const newSavedIds = new Set(savedWordIds);
        newSavedIds.add(word.id);
        setSavedWordIds(newSavedIds);
        
        Alert.alert('Thành công', 'Đã lưu từ!');
      }
    } catch (error) {
      console.error('Error toggling save:', error);
      Alert.alert('Lỗi', 'Không thể lưu từ');
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      if (sound) {
        sound.unloadAsync();
        setSound(null);
      }
      setIsPlaying(false);
    }
  };

  const goToNext = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(currentIndex + 1);
      if (sound) {
        sound.unloadAsync();
        setSound(null);
      }
      setIsPlaying(false);
    }
  };

  if (words.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Đang tải...</Text>
      </SafeAreaView>
    );
  }

  const word = words[currentIndex];
  const isSaved = savedWordIds.has(word.id);

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft color="#3b82f6" size={24} />
            <Text style={styles.backText}>Quay lại</Text>
          </TouchableOpacity>
          
          <Text style={styles.pageIndicator}>
            {currentIndex + 1} / {words.length}
          </Text>
        </View>

        <View style={styles.wordCard}>
          <Text style={styles.wordName}>{word.name}</Text>
          {word.pronunciation && (
            <Text style={styles.pronunciation}>{word.pronunciation}</Text>
          )}
          
          {word.audioUrl && (
            <TouchableOpacity 
              style={styles.playButton}
              onPress={playAudio}
            >
              <Volume2 color="#fff" size={24} />
              <Text style={styles.playButtonText}>
                {isPlaying ? 'Dừng' : 'Nghe phát âm'}
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.meaningSection}>
            <Text style={styles.meaningLabel}>Nghĩa tiếng Việt:</Text>
            <Text style={styles.vietnamese}>{word.definition}</Text>
          </View>

          {word.example && (
            <View style={styles.definitionSection}>
              <Text style={styles.definitionLabel}>Ví dụ:</Text>
              <Text style={styles.definition}>{word.example}</Text>
            </View>
          )}

          {word.level && (
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{word.level}</Text>
            </View>
          )}

          {word.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{word.category}</Text>
            </View>
          )}
        </View>

        {/* Navigation Buttons */}
        {words.length > 1 && (
          <View style={styles.navigation}>
            <TouchableOpacity 
              style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
              onPress={goToPrevious}
              disabled={currentIndex === 0}
            >
              <ChevronLeft color={currentIndex === 0 ? '#d1d5db' : '#3b82f6'} size={28} />
              <Text style={[styles.navText, currentIndex === 0 && styles.navTextDisabled]}>
                Trước
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.navButton, currentIndex === words.length - 1 && styles.navButtonDisabled]}
              onPress={goToNext}
              disabled={currentIndex === words.length - 1}
            >
              <Text style={[styles.navText, currentIndex === words.length - 1 && styles.navTextDisabled]}>
                Sau
              </Text>
              <ChevronRight color={currentIndex === words.length - 1 ? '#d1d5db' : '#3b82f6'} size={28} />
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity 
          style={[styles.saveButton, isSaved && styles.saveButtonActive]}
          onPress={toggleSaveWord}
        >
          <Heart 
            color={isSaved ? '#fff' : '#ef4444'} 
            size={24}
            fill={isSaved ? '#fff' : 'none'}
          />
          <Text style={[styles.saveButtonText, isSaved && styles.saveButtonTextActive]}>
            {isSaved ? 'Đã lưu' : 'Lưu từ này'}
          </Text>
        </TouchableOpacity>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '600',
  },
  pageIndicator: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  wordName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  pronunciation: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  playButton: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  playButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  meaningSection: {
    marginBottom: 16,
  },
  meaningLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  vietnamese: {
    fontSize: 18,
    color: '#1f2937',
    lineHeight: 26,
  },
  definitionSection: {
    marginBottom: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  definitionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  definition: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 22,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 12,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3730a3',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  navButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  navButtonDisabled: {
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  navText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3b82f6',
  },
  navTextDisabled: {
    color: '#d1d5db',
  },
  saveButton: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ef4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonActive: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  saveButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonTextActive: {
    color: '#fff',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 24,
  },
});