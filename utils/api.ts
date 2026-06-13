// utils/api.ts - REFACTORED: Central Data Provider

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ChineseWord,
  DictionaryAPIResponse,
  EnglishWord,
  HSKRawWord,
  Language,
  STORAGE_KEYS,
  Word,
  WordLookupResult
} from './types';

// ============================================================================
// ENGLISH API - Fetch from Dictionary API
// ============================================================================

const DICTIONARY_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';

export const lookupEnglishWord = async (word: string): Promise<WordLookupResult | null> => {
  try {
    const response = await fetch(`${DICTIONARY_API}/${word.trim().toLowerCase()}`);
    
    if (!response.ok) {
      return null;
    }

    const data: DictionaryAPIResponse[] = await response.json();
    
    if (!data || data.length === 0) {
      return null;
    }

    const entry = data[0];
    
    const phonetic = entry.phonetic || 
                     entry.phonetics.find(p => p.text)?.text || 
                     '';
    
    const audioUrl = entry.phonetics.find(p => p.audio)?.audio || '';
    
    const meanings = entry.meanings.map(m => ({
      partOfSpeech: m.partOfSpeech,
      definition: m.definitions[0]?.definition || '',
      example: m.definitions[0]?.example || ''
    }));

    return {
      word: entry.word,
      phonetic,
      audioUrl: audioUrl.startsWith('//') ? `https:${audioUrl}` : audioUrl,
      meanings
    };
  } catch (error) {
    console.error('Error looking up English word:', error);
    return null;
  }
};

export const translateToVietnamese = async (text: string): Promise<string> => {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data[0] && data[0][0] && data[0][0][0]) {
      return data[0][0][0];
    }
    return '';
  } catch (error) {
    console.error('Translation error:', error);
    return '';
  }
};

export const categorizePartOfSpeech = (partOfSpeech: string): string => {
  const map: Record<string, string> = {
    'noun': 'Danh từ',
    'verb': 'Động từ',
    'adjective': 'Tính từ',
    'adverb': 'Trạng từ',
    'pronoun': 'Đại từ',
    'preposition': 'Giới từ',
    'conjunction': 'Liên từ',
    'interjection': 'Thán từ',
    'idiom': 'Thành ngữ'
  };
  
  return map[partOfSpeech.toLowerCase()] || 'Khác';
};

// ============================================================================
// CHINESE API - Load from JSON file
// ============================================================================

let cachedChineseWords: ChineseWord[] | null = null;

export const loadChineseWords = async (): Promise<ChineseWord[]> => {
  try {
    // Return cached if available
    if (cachedChineseWords) {
      return cachedChineseWords;
    }

    // Load from JSON file
    const HSK_OUTPUT = require('../assets/chinese/hsk_output.json');
    
    const words: ChineseWord[] = (HSK_OUTPUT as HSKRawWord[]).map(word => ({
      id: word.id,
      name: word.name,
      definition: word.definition,
      pronunciation: word.pronunciation,
      example: word.example || '',
      category: word.category,
      difficulty: word.difficulty,
      mastery: 0,
      level: word.level,
      audioUrl: word.audioUrl
    }));

    // Cache for future use
    cachedChineseWords = words;
    
    return words;
  } catch (error) {
    console.error('Error loading Chinese words:', error);
    return [];
  }
};

export const getChineseWordsByLevel = async (level: string): Promise<ChineseWord[]> => {
  const allWords = await loadChineseWords();
  if (level === 'Tất cả') {
    return allWords;
  }
  return allWords.filter(w => w.level === level);
};

export const searchChineseWords = async (query: string): Promise<ChineseWord[]> => {
  const allWords = await loadChineseWords();
  const lowerQuery = query.toLowerCase().trim();
  
  if (!lowerQuery) {
    return allWords;
  }
  
  return allWords.filter(w =>
    w.name.toLowerCase().includes(lowerQuery) ||
    w.definition.toLowerCase().includes(lowerQuery) ||
    w.pronunciation.toLowerCase().includes(lowerQuery)
  );
};

// ============================================================================
// STORAGE API - Save/Load words by language
// ============================================================================

export const getSavedWords = async (language: Language): Promise<Word[]> => {
  try {
    const key = language === 'english' 
      ? STORAGE_KEYS.ENGLISH_WORDS 
      : STORAGE_KEYS.CHINESE_WORDS;
    
    const saved = await AsyncStorage.getItem(key);
    
    if (!saved) {
      return [];
    }
    
    return JSON.parse(saved) as Word[];
  } catch (error) {
    console.error(`Error loading saved ${language} words:`, error);
    return [];
  }
};

export const saveWord = async (
  word: EnglishWord | ChineseWord, 
  language: Language
): Promise<boolean> => {
  try {
    const key = language === 'english' 
      ? STORAGE_KEYS.ENGLISH_WORDS 
      : STORAGE_KEYS.CHINESE_WORDS;
    
    const saved = await AsyncStorage.getItem(key);
    const words = saved ? JSON.parse(saved) : [];
    
    // Check if already exists
    if (words.some((w: any) => w.id === word.id)) {
      return false;
    }
    
    words.push(word);
    await AsyncStorage.setItem(key, JSON.stringify(words));
    
    return true;
  } catch (error) {
    console.error(`Error saving ${language} word:`, error);
    return false;
  }
};

export const updateWordMastery = async (
  wordId: string,
  mastery: number,
  language: Language
): Promise<boolean> => {
  try {
    const key = language === 'english' 
      ? STORAGE_KEYS.ENGLISH_WORDS 
      : STORAGE_KEYS.CHINESE_WORDS;
    
    const saved = await AsyncStorage.getItem(key);
    if (!saved) return false;
    
    const words = JSON.parse(saved);
    const updated = words.map((w: any) => 
      w.id === wordId ? { ...w, mastery } : w
    );
    
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.error('Error updating word mastery:', error);
    return false;
  }
};

export const deleteWord = async (
  wordId: string,
  language: Language
): Promise<boolean> => {
  try {
    const key = language === 'english' 
      ? STORAGE_KEYS.ENGLISH_WORDS 
      : STORAGE_KEYS.CHINESE_WORDS;
    
    const saved = await AsyncStorage.getItem(key);
    if (!saved) return false;
    
    const words = JSON.parse(saved);
    const filtered = words.filter((w: any) => w.id !== wordId);
    
    await AsyncStorage.setItem(key, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error('Error deleting word:', error);
    return false;
  }
};

// ============================================================================
// APP SETTINGS API
// ============================================================================

export const getAppSettings = async (): Promise<{ language: Language } | null> => {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch (error) {
    console.error('Error loading app settings:', error);
    return null;
  }
};

export const saveAppSettings = async (language: Language): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS, 
      JSON.stringify({ language })
    );
    return true;
  } catch (error) {
    console.error('Error saving app settings:', error);
    return false;
  }
};

// ============================================================================
// STATISTICS API
// ============================================================================

export const getStatistics = async (language: Language) => {
  const words = await getSavedWords(language);
  
  return {
    totalWords: words.length,
    masteredWords: words.filter(w => w.mastery >= 4).length,
    needReview: words.filter(w => w.mastery < 3),
    byDifficulty: {
      easy: words.filter(w => w.difficulty === 'easy').length,
      medium: words.filter(w => w.difficulty === 'medium').length,
      hard: words.filter(w => w.difficulty === 'hard').length,
    }
  };
};