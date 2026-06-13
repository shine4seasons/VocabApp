// app/add-word.tsx - Thêm KeyboardAvoidingView

import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import { Check, Search, Volume2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { syncWordsToWidget } from '../app/widget_sync';
import { saveWord as apiSaveWord, categorizePartOfSpeech, lookupEnglishWord, translateToVietnamese } from '../utils/api';
import { CATEGORIES, DIFFICULTY_LEVELS, createWord, validateWord } from '../utils/data';
import { Word } from '../utils/types';
export default function AddWord() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Word>>({
    name: '',
    definition: '',
    pronunciation: '',
    example: '',
    category: 'Danh từ',
    difficulty: 'medium',
    mastery: 0,
    level: '',
    audioUrl: ''
  });
  const [suggestions, setSuggestions] = useState<{
    partOfSpeech: string;
    definition: string;
    example: string;
  }[]>([]);

  const searchWord = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập từ cần tra');
      return;
    }

    setLoading(true);
    Keyboard.dismiss(); // ← Đóng bàn phím khi search
    
    try {
      const result = await lookupEnglishWord(searchQuery);
      
      if (!result) {
        Alert.alert('Không tìm thấy', 'Từ này không có trong từ điển. Bạn có thể nhập thủ công.');
        setFormData({
          ...formData,
          name: searchQuery.toLowerCase(),
        });
        setLoading(false);
        return;
      }

      const firstDefinition = result.meanings[0]?.definition || '';
      const vietnameseTranslation = await translateToVietnamese(firstDefinition);

      const category = result.meanings[0]?.partOfSpeech 
        ? categorizePartOfSpeech(result.meanings[0].partOfSpeech)
        : 'Danh từ';

      setFormData({
        name: result.word,
        definition: vietnameseTranslation || firstDefinition,
        pronunciation: result.phonetic,
        example: result.meanings[0]?.example || '',
        category: category,
        difficulty: 'medium',
        mastery: 0,
        level: '',
        audioUrl: result.audioUrl
      });

      setSuggestions(result.meanings.slice(0, 5));

      Alert.alert('Thành công', 'Đã tra từ thành công! Kiểm tra và chỉnh sửa nếu cần.');
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tra từ. Vui lòng thử lại.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const selectSuggestion = async (suggestion: any) => {
    const vietnameseTranslation = await translateToVietnamese(suggestion.definition);
    
    setFormData({
      ...formData,
      definition: vietnameseTranslation || suggestion.definition,
      example: suggestion.example || formData.example,
      category: categorizePartOfSpeech(suggestion.partOfSpeech)
    });
  };

  const playAudio = async () => {
    if (!formData.audioUrl) {
      Alert.alert('Thông báo', 'Không có audio cho từ này');
      return;
    }

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: formData.audioUrl },
        { shouldPlay: true }
      );
      await sound.playAsync();
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể phát audio');
      console.error(error);
    }
  };

  const saveWord = async () => {
    const validation = validateWord(formData);
    if (!validation.isValid) {
      Alert.alert('Lỗi', validation.errors.join('\n'));
      return;
    }
 
    try {
      const newWord = createWord(formData);
      const success = await apiSaveWord(newWord, 'english');
      if (success) {
        await syncWordsToWidget();
        Alert.alert('Thành công', 'Đã thêm từ mới!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        throw new Error('Save failed');
      }
     } catch (error) {
       Alert.alert('Lỗi', 'Không thể lưu từ vựng');
       console.error(error);
     }
   };

  return (
    <SafeAreaView style={[styles.keyboardView, Platform.OS === 'android' && { paddingTop: StatusBar.currentHeight }]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={100}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.form}>
              <View style={styles.searchSection}>
                <Text style={styles.sectionTitle}>Tra từ tự động</Text>
                <View style={styles.searchContainer}>
                  <TextInput
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Nhập từ tiếng Anh..."
                    autoCapitalize="none"
                    onSubmitEditing={searchWord}
                    returnKeyType="search"
                  />
                  <TouchableOpacity 
                    style={styles.searchButton}
                    onPress={searchWord}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Search color="#fff" size={20} />
                    )}
                  </TouchableOpacity>
                </View>
                <Text style={styles.searchHint}>
                  💡 Nhập từ tiếng Anh và nhấn tìm kiếm để tự động điền thông tin
                </Text>
              </View>

              {suggestions.length > 0 && (
                <View style={styles.suggestionsSection}>
                  <Text style={styles.sectionTitle}>Các nghĩa khác:</Text>
                  {suggestions.map((suggestion, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.suggestionCard}
                      onPress={() => selectSuggestion(suggestion)}
                    >
                      <View style={styles.suggestionHeader}>
                        <Text style={styles.suggestionPartOfSpeech}>
                          {categorizePartOfSpeech(suggestion.partOfSpeech)}
                        </Text>
                      </View>
                      <Text style={styles.suggestionDefinition}>{suggestion.definition}</Text>
                      {suggestion.example && (
                        <Text style={styles.suggestionExample}>&quot;{suggestion.example}&quot;</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <View style={styles.formSection}>
                <Text style={styles.sectionTitle}>Thông tin từ vựng</Text>

                <Text style={styles.label}>Từ tiếng Anh *</Text>
                <View style={styles.inputWithButton}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={formData.name}
                    onChangeText={(text) => setFormData({ ...formData, name: text })}
                    placeholder="VD: happy"
                    autoCapitalize="none"
                    returnKeyType="next"
                  />
                  {formData.audioUrl && (
                    <TouchableOpacity 
                      style={styles.audioButton}
                      onPress={playAudio}
                    >
                      <Volume2 color="#3b82f6" size={20} />
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.label}>Nghĩa tiếng Việt *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.definition}
                  onChangeText={(text) => setFormData({ ...formData, definition: text })}
                  placeholder="VD: hạnh phúc"
                  multiline
                  returnKeyType="next"
                />

                <Text style={styles.label}>Phiên âm</Text>
                <TextInput
                  style={styles.input}
                  value={formData.pronunciation}
                  onChangeText={(text) => setFormData({ ...formData, pronunciation: text })}
                  placeholder="VD: /ˈhæpi/"
                  returnKeyType="next"
                />

                <Text style={styles.label}>Ví dụ</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.example}
                  onChangeText={(text) => setFormData({ ...formData, example: text })}
                  placeholder="VD: I am very happy today."
                  multiline
                  numberOfLines={3}
                  returnKeyType="done"
                />

                <Text style={styles.label}>Loại từ</Text>
                <View style={styles.categoryButtons}>
                  {CATEGORIES.filter(c => c !== 'Tất cả').map(cat => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryButton,
                        formData.category === cat && styles.categoryButtonActive
                      ]}
                      onPress={() => setFormData({ ...formData, category: cat })}
                    >
                      <Text style={[
                        styles.categoryButtonText,
                        formData.category === cat && styles.categoryButtonTextActive
                      ]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>Độ khó</Text>
                <View style={styles.difficultyButtons}>
                  {DIFFICULTY_LEVELS.map(level => (
                    <TouchableOpacity
                      key={level.value}
                      style={[
                        styles.difficultyButton,
                        formData.difficulty === level.value && { 
                          backgroundColor: level.color,
                          borderColor: level.color
                        }
                      ]}
                      onPress={() => setFormData({ ...formData, difficulty: level.value })}
                    >
                      <Text style={[
                        styles.difficultyButtonText,
                        formData.difficulty === level.value && { color: '#fff' }
                      ]}>
                        {level.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity 
                  style={[styles.button, styles.saveButton]} 
                  onPress={saveWord}
                >
                  <Check color="#fff" size={20} />
                  <Text style={styles.saveButtonText}>Lưu từ</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]} 
                  onPress={() => router.back()}
                >
                  <X color="#374151" size={20} />
                  <Text style={styles.cancelButtonText}>Hủy</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40, // ← Thêm padding dưới
  },
  form: {
    padding: 16,
  },
  searchSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1f2937',
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#3b82f6',
    padding: 12,
    borderRadius: 8,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    fontStyle: 'italic',
  },
  suggestionsSection: {
    marginBottom: 24,
  },
  suggestionCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  suggestionPartOfSpeech: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  suggestionDefinition: {
    fontSize: 14,
    color: '#1f2937',
    marginBottom: 4,
  },
  suggestionExample: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  formSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
    color: '#1f2937',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  inputWithButton: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  audioButton: {
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 8,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoryButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
  },
  categoryButtonActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  categoryButtonText: {
    color: '#6b7280',
  },
  categoryButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  difficultyButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  difficultyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  difficultyButtonText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 20, // ← Thêm margin bottom
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  saveButton: {
    backgroundColor: '#3b82f6',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#e5e7eb',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
});