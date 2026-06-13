import { getSavedWords } from '../utils/api';
import { Word } from '../utils/types';

export const syncWidgetData = async (word: Word) => {
  try {
    // Keep platform-specific widget storage logic here if needed
    await Promise.resolve();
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