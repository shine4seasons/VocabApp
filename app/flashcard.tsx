// app/flashcard.tsx - WITH AUDIO SUPPORT

import { Audio } from 'expo-av';
import { useFocusEffect } from 'expo-router';
import { ArrowLeft, ArrowRight, RotateCcw, Star, Volume2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSavedWords, updateWordMastery } from '../utils/api';
import { shuffleWords } from '../utils/data';
import { ChineseWord, Language, Word } from '../utils/types';

export default function Flashcard() {
  const [words, setWords] = useState<(Word | ChineseWord)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const loadLanguage = useCallback(async () => {
    try {
      const settings = await getSavedWords(currentLanguage);
      if (settings) setCurrentLanguage(settings as any);
    } catch (error) {
      console.error('Error loading language:', error);
    }
  }, [currentLanguage]);

  useEffect(() => {
    loadLanguage();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound, loadLanguage]);

  const loadWords = useCallback(async () => {
    try {
      const all = await getSavedWords(currentLanguage);
      if (all) setWords(shuffleWords(all));
    } catch (error) {
      console.error('Error loading words:', error);
    }
  }, [currentLanguage]);

  useFocusEffect(
    useCallback(() => {
      if (currentLanguage) {
        loadWords();
      }
    }, [currentLanguage, loadWords])
  );

  const playAudio = async () => {
    const word = words[currentIndex];
    const audioUrl = (word as any).audioUrl;

    if (!audioUrl) {
      Alert.alert('Thông báo', 'Từ này không có audio');
      return;
    }

    try {
      setIsPlaying(true);
      
      // Unload previous sound if exists
      if (sound) {
        await sound.unloadAsync();
      }

      // Configure audio mode
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      // Load and play new sound
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true }
      );
      
      setSound(newSound);

      // Set callback when sound finishes
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Lỗi', 'Không thể phát audio');
      setIsPlaying(false);
    }
  };

  const nextCard = () => {
    setShowAnswer(false);
    setCurrentIndex((currentIndex + 1) % words.length);
    if (sound) {
      sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
  };

  const prevCard = () => {
    setShowAnswer(false);
    setCurrentIndex(currentIndex === 0 ? words.length - 1 : currentIndex - 1);
    if (sound) {
      sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
  };

  const updateMastery = async (level: number) => {
    const word = words[currentIndex];
    await updateWordMastery(word.id, level, currentLanguage);
    setWords(words.map(w => w.id === word.id ? { ...w, mastery: level } : w));
  };

  const resetCards = () => {
    Alert.alert(
      'Bắt đầu lại',
      'Bạn muốn học lại từ đầu?',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'OK', 
          onPress: () => {
            setCurrentIndex(0);
            setShowAnswer(false);
          }
        }
      ]
    );
  };

  if (words.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Chưa có từ vựng nào!</Text>
        <Text style={styles.emptySubtext}>Thêm từ mới để bắt đầu học</Text>
      </View>
    );
  }

  const word = words[currentIndex];
  const progress = ((currentIndex + 1) / words.length) * 100;
  
  const isEnglish = currentLanguage === 'english';
  const frontText = isEnglish ? (word as Word).name : (word as ChineseWord).name;
  const backText = isEnglish ? (word as Word).definition : (word as ChineseWord).definition;
  const pronunciation = isEnglish ? (word as Word).pronunciation : (word as ChineseWord).pronunciation;
  const example = isEnglish ? (word as Word).example : (word as ChineseWord).example;
  const hasAudio = !!(word as any).audioUrl;

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.counter}>
          {currentIndex + 1} / {words.length}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.card}
        onPress={() => setShowAnswer(!showAnswer)}
        activeOpacity={0.9}
      >
        {!showAnswer ? (
          <View style={styles.cardContent}>
            <Text style={styles.english}>{frontText}</Text>
            {pronunciation ? (
              <Text style={styles.pronunciation}>{pronunciation}</Text>
            ) : null}
            
            {hasAudio && (
              <TouchableOpacity 
                style={[styles.audioButton, isPlaying && styles.audioButtonPlaying]}
                onPress={playAudio}
                disabled={isPlaying}
              >
                <Volume2 color={isPlaying ? '#9ca3af' : '#3b82f6'} size={24} />
                <Text style={[styles.audioButtonText, isPlaying && styles.audioButtonTextPlaying]}>
                  {isPlaying ? 'Đang phát...' : 'Nghe phát âm'}
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{word.category}</Text>
            </View>
            <Text style={styles.hint}>👆 Nhấn để xem nghĩa</Text>
          </View>
        ) : (
          <View style={styles.cardContent}>
            <Text style={styles.vietnamese}>{backText}</Text>
            {example ? (
              <View style={styles.exampleContainer}>
                <Text style={styles.exampleLabel}>Ví dụ:</Text>
                <Text style={styles.example}>{example}</Text>
              </View>
            ) : null}
            
            <View style={styles.masteryContainer}>
              <Text style={styles.masteryLabel}>Mức độ thành thạo:</Text>
              <View style={styles.stars}>
                {[...Array(5)].map((_, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={() => updateMastery(i + 1)}
                  >
                    <Star
                      size={32}
                      color={i < word.mastery ? '#fbbf24' : '#d1d5db'}
                      fill={i < word.mastery ? '#fbbf24' : 'none'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.navigation}>
        <TouchableOpacity 
          style={styles.navButton} 
          onPress={prevCard}
        >
          <ArrowLeft color="#3b82f6" size={28} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.resetButton} 
          onPress={resetCards}
        >
          <RotateCcw color="#6b7280" size={24} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.navButton, styles.nextButton]} 
          onPress={nextCard}
        >
          <ArrowRight color="#fff" size={28} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    padding: 32,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6b7280',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#9ca3af',
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
  },
  counter: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  cardContent: {
    alignItems: 'center',
    gap: 16,
    width: '100%',
  },
  english: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
  },
  pronunciation: {
    fontSize: 18,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  audioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
    marginTop: 8,
  },
  audioButtonPlaying: {
    backgroundColor: '#f3f4f6',
  },
  audioButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3b82f6',
  },
  audioButtonTextPlaying: {
    color: '#9ca3af',
  },
  categoryBadge: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  vietnamese: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3b82f6',
    textAlign: 'center',
  },
  exampleContainer: {
    width: '100%',
    backgroundColor: '#f3f4f6',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  exampleLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  example: {
    fontSize: 16,
    color: '#1f2937',
    fontStyle: 'italic',
  },
  hint: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 20,
  },
  masteryContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  masteryLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    fontWeight: '600',
  },
  stars: {
    flexDirection: 'row',
    gap: 8,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 32,
  },
  navButton: {
    backgroundColor: '#fff',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nextButton: {
    backgroundColor: '#3b82f6',
  },
  resetButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
});