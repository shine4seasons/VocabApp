import { getSavedWords } from '../utils/api';
import { Word } from '../utils/types';

export const syncWidgetData = async (word: Word) => {
  try {
    // Lưu dữ liệu để widget đọc (giữ behavior cũ)
    await Promise.resolve(); // ...existing code may keep writing to native storage if needed
    // If you want to persist, call platform-specific API here.
  } catch (error) {
    console.error('Error syncing widget:', error);
  }
};

export const getRandomWord = async (): Promise<Word | null> => {
  try {
    const words = (await getSavedWords('english')) as Word[];
    if (!words || words.length === 0) return null;
    return words[Math.floor(Math.random() * words.length)];
  } catch (error) {
    console.error('Error getting random word:', error);
    return null;
  }
};