// app/browse-chinese.tsx - WITH AUDIO SUPPORT

import { Audio } from 'expo-av';
import { Plus, Search, Volume2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { saveWord as apiSaveWord, getSavedWords } from '../utils/api';
import { ChineseWord } from '../utils/types';

// Import file JSON tổng hợp
const HSK_OUTPUT = require('../assets/chinese/hsk_output.json');

const HSK_LEVELS = ['Tất cả', 'HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6', 'HSK7-9'];

export default function BrowseChinese() {
  const [allWords, setAllWords] = useState<ChineseWord[]>([]);
  const [filteredWords, setFilteredWords] = useState<ChineseWord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('Tất cả');
  const [addedWordIds, setAddedWordIds] = useState<Set<string>>(new Set());
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  const loadAllWords = useCallback(() => {
    const words: ChineseWord[] = (HSK_OUTPUT as any[]).map(word => ({
      ...word,
      level: word.level
    }));
    setAllWords(words);
    setFilteredWords(words);
  }, []);

  const loadAddedWords = useCallback(async () => {
    try {
      const saved = await getSavedWords('chinese') as ChineseWord[];
      if (saved) {
        setAddedWordIds(new Set(saved.map(w => w.id)));
      }
    } catch (error) {
      console.error('Error loading added words:', error);
    }
  }, []);

  useEffect(() => {
    loadAllWords();
    loadAddedWords();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound, loadAllWords, loadAddedWords]);

  const filterWords = useCallback(() => {
    let filtered = allWords;

    if (selectedLevel !== 'Tất cả') {
      filtered = filtered.filter(w => w.level === selectedLevel);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(w =>
        w.name.toLowerCase().includes(query) ||
        w.definition.toLowerCase().includes(query) ||
        w.pronunciation.toLowerCase().includes(query)
      );
    }

    setFilteredWords(filtered);
  }, [allWords, selectedLevel, searchQuery]);

  useEffect(() => {
    filterWords();
  }, [filterWords]);

  const playAudio = async (word: ChineseWord) => {
    const audioUrl = word.audioUrl;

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

  const addWord = async (word: ChineseWord) => {
    try {
      const newWord = { ...word, mastery: 0 };
      const success = await apiSaveWord(newWord, 'chinese');
      if (!success) {
        throw new Error('Không thể lưu');
      }
      setAddedWordIds(prev => new Set([...prev, word.id]));
      Alert.alert('Thành công', 'Đã thêm từ vào danh sách học!');
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể thêm từ');
      console.error(error);
    }
  };

  const renderWord = ({ item }: { item: ChineseWord }) => {
    const isAdded = addedWordIds.has(item.id);
    const isPlaying = playingAudioId === item.id;
    const hasAudio = !!item.audioUrl;

    return (
      <View style={styles.wordCard}>
        <View style={styles.wordContent}>
          <View style={styles.wordHeader}>
            <Text style={styles.chineseName}>{item.name}</Text>
            <View style={styles.wordHeaderRight}>
              {hasAudio && (
                <TouchableOpacity
                  style={[styles.audioIconButton, isPlaying && styles.audioIconButtonPlaying]}
                  onPress={() => playAudio(item)}
                >
                  <Volume2 
                    color={isPlaying ? '#9ca3af' : '#3b82f6'} 
                    size={20} 
                  />
                </TouchableOpacity>
              )}
              <View style={[styles.levelBadge, { backgroundColor: getLevelColor(item.level) }]}>
                <Text style={styles.levelText}>{item.level}</Text>
              </View>
            </View>
          </View>

          {item.pronunciation && (
            <Text style={styles.pronunciation}>{item.pronunciation}</Text>
          )}

          <Text style={styles.definition}>{item.definition || 'Chưa có nghĩa'}</Text>

          {item.example && (
            <Text style={styles.example}>{item.example}</Text>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.addButton,
            isAdded && styles.addButtonDisabled
          ]}
          onPress={() => addWord(item)}
          disabled={isAdded}
        >
          {isAdded ? (
            <Text style={styles.addButtonTextDisabled}>✓ Đã thêm</Text>
          ) : (
            <>
              <Plus color="#fff" size={16} />
              <Text style={styles.addButtonText}>Thêm</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  const getLevelColor = (level: string): string => {
    const colors: Record<string, string> = {
      HSK1: '#10b981',
      HSK2: '#3b82f6',
      HSK3: '#8b5cf6',
      HSK4: '#f59e0b',
      HSK5: '#ef4444',
      HSK6: '#ec4899',
    };
    return colors[level] || '#6b7280';
  };

  return (
    <SafeAreaView style={[styles.container, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search color="#6b7280" size={20} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm từ, nghĩa hoặc pinyin..."
          />
        </View>
      </View>

      <View style={styles.filterSection}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={HSK_LEVELS}
          keyExtractor={item => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.levelButton,
                selectedLevel === item && styles.levelButtonActive,
                selectedLevel === item && item !== 'Tất cả' && { backgroundColor: getLevelColor(item) }
              ]}
              onPress={() => setSelectedLevel(item)}
            >
              <Text style={[
                styles.levelButtonText,
                selectedLevel === item && styles.levelButtonTextActive
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={styles.statsBar}>
        <Text style={styles.statsText}>
          Tìm thấy {filteredWords.length} từ
        </Text>
        <Text style={styles.statsText}>
          Đã thêm: {addedWordIds.size}
        </Text>
      </View>

      <FlatList
        data={filteredWords}
        keyExtractor={item => item.id}
        renderItem={renderWord}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Không tìm thấy từ nào</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  searchSection: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1f2937',
  },
  filterSection: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  levelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  levelButtonActive: {
    backgroundColor: '#3b82f6',
  },
  levelButtonText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  levelButtonTextActive: {
    color: '#fff',
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statsText: {
    fontSize: 12,
    color: '#6b7280',
  },
  listContent: {
    padding: 16,
  },
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  wordContent: {
    marginBottom: 12,
  },
  wordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  wordHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chineseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  audioIconButton: {
    padding: 6,
    backgroundColor: '#eff6ff',
    borderRadius: 20,
  },
  audioIconButtonPlaying: {
    backgroundColor: '#f3f4f6',
  },
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
  },
  pronunciation: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    marginBottom: 6,
  },
  definition: {
    fontSize: 16,
    color: '#1f2937',
    marginBottom: 6,
  },
  example: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#3b82f6',
  },
  addButton: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  addButtonTextDisabled: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
  },
});