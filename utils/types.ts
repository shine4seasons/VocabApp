// utils/types.ts - REFACTORED VERSION

export type Language = 'english' | 'chinese';

// Unified Word interface - same structure for both English and Chinese
export interface Word {
  id: string;
  name: string; // Word name (English or Chinese)
  definition: string; // Vietnamese meaning
  pronunciation: string; // Romanization or IPA
  example: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  mastery: number; // 0-5 stars
  level: string; // HSK1, HSK2, etc. for Chinese; empty or default for English
  audioUrl?: string;
}

// Legacy support - separate types for backward compatibility
export interface EnglishWord extends Word {
}

export interface ChineseWord extends Word {
}

// Storage keys
export const STORAGE_KEYS = {
  ENGLISH_WORDS: 'saved_english_words',
  CHINESE_WORDS: 'saved_chinese_words',
  SAVED_WORDS: 'saved_words',
  APP_SETTINGS: 'app_settings',
  WIDGET_SETTINGS: 'widget_settings',
} as const;

// App Settings
export interface AppSettings {
  language: Language;
  lastStudyDate?: string;
  streak?: number;
}

// Statistics
export interface Stats {
  totalWords: number;
  masteredWords: number;
  streak: number;
  lastStudyDate: string | null;
}

// Difficulty Level
export interface DifficultyLevel {
  value: 'easy' | 'medium' | 'hard';
  label: string;
  color: string;
}

// Quiz Score
export interface QuizScore {
  correct: number;
  total: number;
}

// Widget Settings
export interface WidgetSettings {
  wordCount: number;
  updateInterval: number; // in minutes
}

// Dictionary API Response (for English)
export interface DictionaryAPIResponse {
  word: string;
  phonetic?: string;
  phonetics: Array<{
    text?: string;
    audio?: string;
  }>;
  meanings: Array<{
    partOfSpeech: string;
    definitions: Array<{
      definition: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }>;
  }>;
}

// Word Lookup Result
export interface WordLookupResult {
  word: string;
  phonetic: string;
  audioUrl: string;
  meanings: Array<{
    partOfSpeech: string;
    definition: string;
    example: string;
  }>;
}

// HSK Raw Data (from JSON)
export interface HSKRawWord {
  id: string;
  name: string;
  definition: string;
  pronunciation: string;
  example: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  level: string;
  audioUrl?: string;
}