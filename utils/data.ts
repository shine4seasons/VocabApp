// utils/data.ts - REFACTORED: Constants and Helper Functions

import { DifficultyLevel, EnglishWord, Word } from './types';

// ============================================================================
// CATEGORIES
// ============================================================================

export const CATEGORIES: string[] = [
  'Tất cả',
  'Động từ',
  'Danh từ', 
  'Tính từ',
  'Trạng từ',
  'Thán từ',
  'Thành ngữ',
  'Khác'
];

export const CATEGORY_COLORS: Record<string, string> = {
  'Động từ': '#3b82f6',
  'Danh từ': '#10b981',
  'Tính từ': '#8b5cf6',
  'Trạng từ': '#f59e0b',
  'Thán từ': '#ec4899',
  'Thành ngữ': '#f59e0b',
  'Khác': '#6b7280'
};

// ============================================================================
// HSK LEVELS
// ============================================================================

export const HSK_LEVELS = [
  'Tất cả', 
  'HSK1', 
  'HSK2', 
  'HSK3', 
  'HSK4', 
  'HSK5', 
  'HSK6', 
  'HSK7-9'
];

export const HSK_LEVEL_COLORS: Record<string, string> = {
  'HSK1': '#10b981',
  'HSK2': '#3b82f6',
  'HSK3': '#8b5cf6',
  'HSK4': '#f59e0b',
  'HSK5': '#ef4444',
  'HSK6': '#ec4899',
  'HSK7-9': '#6b7280',
};

// ============================================================================
// DIFFICULTY LEVELS
// ============================================================================

export const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  { value: 'easy', label: 'Dễ', color: '#10b981' },
  { value: 'medium', label: 'Trung bình', color: '#f59e0b' },
  { value: 'hard', label: 'Khó', color: '#ef4444' }
];

// ============================================================================
// SAMPLE DATA (for first-time setup)
// ============================================================================

export const SAMPLE_ENGLISH_WORDS: EnglishWord[] = [
  {
    id: "sample_1",
    name: "hello",
    definition: "xin chào", // Vietnamese meaning (use definition)
    pronunciation: "/həˈləʊ/",
    example: "Hello, how are you?",
    category: "Thán từ",
    difficulty: "easy",
    mastery: 0,
    level: "",
    audioUrl: "https://ssl.gstatic.com/dictionary/static/sounds/20200429/hello--_gb_1.mp3"
  },
  {
    id: "sample_2",
    name: "study",
    definition: "học, nghiên cứu",
    pronunciation: "/ˈstʌdi/",
    example: "I study English every day.",
    category: "Động từ",
    difficulty: "easy",
    mastery: 0,
    level: ""
  },
  {
    id: "sample_3",
    name: "beautiful",
    definition: "đẹp",
    pronunciation: "/ˈbjuːtɪfl/",
    example: "She has beautiful eyes.",
    category: "Tính từ",
    difficulty: "medium",
    mastery: 0,
    level: ""
  },
  {
    id: "sample_4",
    name: "knowledge",
    definition: "kiến thức",
    pronunciation: "/ˈnɒlɪdʒ/",
    example: "Knowledge is power.",
    category: "Danh từ",
    difficulty: "medium",
    mastery: 0,
    level: ""
  },
  {
    id: "sample_5",
    name: "achieve",
    definition: "đạt được, hoàn thành",
    pronunciation: "/əˈtʃiːv/",
    example: "She achieved her goal.",
    category: "Động từ",
    difficulty: "medium",
    mastery: 1,
    level: ""
  }
];

// Alias for backward compatibility
export const SAMPLE_WORDS = SAMPLE_ENGLISH_WORDS;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export const createEnglishWord = (data: Partial<Word>): Word => {
  return {
    id: data.id || `word_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name || '',
    definition: data.definition || '',
    pronunciation: data.pronunciation || '',
    example: data.example || '',
    category: data.category || 'Danh từ',
    difficulty: data.difficulty || 'medium',
    mastery: data.mastery || 0,
    level: data.level || '',
    audioUrl: data.audioUrl || ''
  };
};

export const createChineseWord = (data: Partial<Word>): Word => {
  return {
    id: data.id || `word_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name || '',
    definition: data.definition || '',
    pronunciation: data.pronunciation || '',
    example: data.example || '',
    category: data.category || 'verb',
    difficulty: data.difficulty || 'medium',
    mastery: data.mastery || 0,
    level: data.level || 'HSK1',
    audioUrl: data.audioUrl || ''
  };
};

// Generic createWord function (works for both English and Chinese)
export const createWord = (data: Partial<Word>): Word => {
  return {
    id: data.id || `word_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name || '',
    definition: data.definition || '',
    pronunciation: data.pronunciation || '',
    example: data.example || '',
    category: data.category || 'Danh từ',
    difficulty: data.difficulty || 'medium',
    mastery: data.mastery || 0,
    level: data.level || '',
    audioUrl: data.audioUrl || ''
  };
};

export const validateEnglishWord = (word: Partial<Word>): { 
  isValid: boolean; 
  errors: string[] 
} => {
  const errors: string[] = [];
  
  if (!word.name || word.name.trim() === '') {
    errors.push('Vui lòng nhập từ');
  }
  
  if (!word.definition || word.definition.trim() === '') {
    errors.push('Vui lòng nhập nghĩa tiếng Việt');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateChineseWord = (word: Partial<Word>): { 
  isValid: boolean; 
  errors: string[] 
} => {
  const errors: string[] = [];
  
  if (!word.name || word.name.trim() === '') {
    errors.push('Vui lòng nhập từ tiếng Trung');
  }
  
  if (!word.definition || word.definition.trim() === '') {
    errors.push('Vui lòng nhập nghĩa tiếng Việt');
  }
  
  if (!word.pronunciation || word.pronunciation.trim() === '') {
    errors.push('Vui lòng nhập phiên âm (pinyin)');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Generic validateWord function (works for both English and Chinese)
export const validateWord = (word: Partial<Word>): { 
  isValid: boolean; 
  errors: string[] 
} => {
  const errors: string[] = [];
  
  if (!word.name || word.name.trim() === '') {
    errors.push('Vui lòng nhập từ');
  }
  
  if (!word.definition || word.definition.trim() === '') {
    errors.push('Vui lòng nhập nghĩa tiếng Việt');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const getCategoryColor = (category: string): string => {
  return CATEGORY_COLORS[category] || '#6b7280';
};

export const getHSKLevelColor = (level: string): string => {
  return HSK_LEVEL_COLORS[level] || '#6b7280';
};

export const getDifficultyColor = (difficulty: 'easy' | 'medium' | 'hard'): string => {
  const colors = {
    easy: '#10b981',
    medium: '#f59e0b',
    hard: '#ef4444'
  };
  return colors[difficulty];
};

export const getMasteryLabel = (mastery: number): string => {
  if (mastery === 0) return 'Chưa học';
  if (mastery >= 4) return 'Đã thuộc';
  if (mastery >= 2) return 'Đang học';
  return 'Mới bắt đầu';
};

export const getMasteryColor = (mastery: number): string => {
  if (mastery === 0) return '#9ca3af';
  if (mastery >= 4) return '#10b981';
  if (mastery >= 2) return '#f59e0b';
  return '#3b82f6';
};

// ============================================================================
// SORTING & FILTERING
// ============================================================================

export const sortWordsByMastery = <T extends { mastery: number }>(
  words: T[], 
  ascending: boolean = true
): T[] => {
  return [...words].sort((a, b) => 
    ascending ? a.mastery - b.mastery : b.mastery - a.mastery
  );
};

export const sortWordsByDate = <T extends { id: string }>(
  words: T[], 
  newest: boolean = true
): T[] => {
  return [...words].sort((a, b) => {
    // Sort by ID timestamp (ID format: word_${Date.now()}_...)
    const getTimestamp = (id: string) => {
      const parts = id.split('_');
      return parts.length > 1 ? parseInt(parts[1]) : 0;
    };
    const timeA = getTimestamp(a.id);
    const timeB = getTimestamp(b.id);
    return newest ? timeB - timeA : timeA - timeB;
  });
};

export const filterWordsByCategory = <T extends { category: string }>(
  words: T[], 
  category: string
): T[] => {
  if (category === 'Tất cả') return words;
  return words.filter(w => w.category === category);
};

export const filterWordsByDifficulty = <T extends { difficulty: string }>(
  words: T[], 
  difficulty: 'easy' | 'medium' | 'hard'
): T[] => {
  return words.filter(w => w.difficulty === difficulty);
};

export const filterWordsByMastery = <T extends { mastery: number }>(
  words: T[], 
  minMastery: number,
  maxMastery: number
): T[] => {
  return words.filter(w => w.mastery >= minMastery && w.mastery <= maxMastery);
};

export const shuffleWords = <T>(words: T[]): T[] => {
  return [...words].sort(() => Math.random() - 0.5);
};