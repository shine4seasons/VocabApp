// app/word-list.tsx - WITH AUDIO SUPPORT

import { Audio } from 'expo-av';
import { useFocusEffect } from 'expo-router';
import { BookOpen, Star, Trash2, Volume2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { deleteWord as apiDeleteWord, getSavedWords } from '../utils/api';
import { CATEGORIES, filterWordsByCategory, getCategoryColor } from '../utils/data';
import { ChineseWord, Language, Word } from '../utils/types';

export default function WordList() {
  const [words, setWords] = useState<(Word | ChineseWord)[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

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
      if (all) setWords(all);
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

  const playAudio = async (word: Word | ChineseWord) => {
    const audioUrl = (word as any).audioUrl;

    if (!audioUrl) {
      Alert.alert('Thông báo', 'Từ này không có audio');
      return;
    }

    try {
      // If already playing this audio, stop it
      if (playingAudioId === word.id && sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
        setPlayingAudioId(null);
        return;
      }

      // Stop previous audio if any
      if (sound) {
        await sound.unloadAsync();
      }

      setPlayingAudioId(word.id);

      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true }
      );
      
      setSound(newSound);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingAudioId(null);
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Lỗi', 'Không thể phát audio');
      setPlayingAudioId(null);
    }
  };

  const deleteWord = async (id: string) => {
    Alert.alert(
      'Xác nhận',
      'Bạn có chắc muốn xóa từ này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            const success = await apiDeleteWord(id, currentLanguage);
            if (success) {
              await loadWords();
            }
           }
         }
       ]
     );
   };

  const filteredWords = filterWordsByCategory(words, selectedCategory);

  const renderWord = ({ item }: { item: Word | ChineseWord }) => {
    const isEnglish = currentLanguage === 'english';
    const wordText = isEnglish ? (item as Word).definition : (item as ChineseWord).name;
    const meaningText = isEnglish ? (item as Word).definition : (item as ChineseWord).definition;
    const pronunciation = isEnglish ? (item as Word).pronunciation : (item as ChineseWord).pronunciation;
    const example = isEnglish ? (item as Word).example : (item as ChineseWord).example;
    const hasAudio = !!(item as any).audioUrl;
    const isPlaying = playingAudioId === item.id;

    return (
      <View style={styles.wordCard}>
        <View style={styles.wordHeader}>
          <View style={styles.wordTitleRow}>
            <Text style={styles.wordEnglish}>{wordText}</Text>

            {hasAudio && (
              <TouchableOpacity
                style={[styles.audioIconButton, isPlaying && styles.audioIconButtonPlaying]}
                onPress={() => playAudio(item)}
              >
                <Volume2 
                  color={isPlaying ? '#9ca3af' : '#3b82f6'} 
                  size={18} 
                />
              </TouchableOpacity>
            )}

            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
              <Text style={styles.categoryBadgeText}>{item.category}</Text>
            </View>
          </View>

          {pronunciation ? (
            <Text style={styles.pronunciation}>{pronunciation}</Text>
          ) : null}
        </View>

        <Text style={styles.vietnamese}>{meaningText}</Text>

        {example ? (
          <Text style={styles.example}>{example}</Text>
        ) : null}

        <View style={styles.wordFooter}>
          <View style={styles.stars}>
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={18}
                color={i < item.mastery ? '#fbbf24' : '#d1d5db'}
                fill={i < item.mastery ? '#fbbf24' : 'none'}
              />
            ))}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => deleteWord(item.id)}
            >
              <Trash2 color="#ef4444" size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
        <View style={styles.filterContainer}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={CATEGORIES}
            keyExtractor={item => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedCategory === item && styles.filterButtonActive
                ]}
                onPress={() => setSelectedCategory(item)}
              >
                <Text style={[
                  styles.filterButtonText,
                  selectedCategory === item && styles.filterButtonTextActive
                ]}>
                  {item}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {filteredWords.length === 0 ? (
          <View style={styles.emptyContainer}>
            <BookOpen color="#d1d5db" size={64} />
            <Text style={styles.emptyText}>Chưa có từ vựng nào</Text>
            <Text style={styles.emptySubtext}>Thêm từ mới để bắt đầu học!</Text>
          </View>
        ) : (
          <FlatList
            data={filteredWords}
            keyExtractor={item => item.id}
            renderItem={renderWord}
            contentContainerStyle={styles.listContent}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#3b82f6',
  },
  filterButtonText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
  },
  wordCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  wordHeader: {
    marginBottom: 8,
  },
  wordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  wordEnglish: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  audioIconButton: {
    padding: 4,
    backgroundColor: '#eff6ff',
    borderRadius: 16,
  },
  audioIconButtonPlaying: {
    backgroundColor: '#f3f4f6',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  pronunciation: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  vietnamese: {
    fontSize: 16,
    color: '#1f2937',
    marginBottom: 8,
  },
  example: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#3b82f6',
    marginBottom: 12,
  },
  wordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stars: {
    flexDirection: 'row',
    gap: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6b7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
});