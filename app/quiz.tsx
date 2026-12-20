// app/quiz.tsx - WITH AUDIO SUPPORT

import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import { Check, RotateCcw, Trophy, Volume2, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
import { getAppSettings, getSavedWords, updateWordMastery } from '../utils/api';
import { shuffleWords } from '../utils/data';
import { ChineseWord, Language, QuizScore, Word } from '../utils/types';

export default function Quiz() {
  const router = useRouter();
  const [words, setWords] = useState<(Word | ChineseWord)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState<QuizScore>({ correct: 0, total: 0 });
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<Language>('english');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const scrollRef = useRef<ScrollView | null>(null);
  const inputRef = useRef<any>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e: any) => {
      // Delay a bit to ensure layout updated, then measure input and scroll
      setTimeout(() => {
        try {
          if (inputRef.current && scrollRef.current) {
            inputRef.current.measureInWindow((x: number, y: number) => {
              // Move input near top (adjust offset as needed)
              const offset = Math.max(y - 100, 0);
              scrollRef.current?.scrollTo({ y: offset, animated: true });
            });
          }
        } catch {
          // Ignore measurement errors
        }
      }, 50);
    });

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      // optional: scroll back to top
      setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 50);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const loadWords = useCallback(async () => {
    const allWords = await getSavedWords(currentLanguage);
    if (allWords) {
      const shuffled = shuffleWords(allWords);
      setWords(shuffled);
      setCurrentIndex(0);
      setScore({ correct: 0, total: 0 });
      setQuizFinished(false);
    }
  }, [currentLanguage]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      const settings = await getAppSettings();
      const language = settings?.language ?? 'english';
      const saved = await getSavedWords(language);
      if (active) {
        setCurrentLanguage(language);
        setWords(shuffleWords(saved ?? []));
      }
    }
    initialize().catch(error => console.error('Error loading quiz:', error));
    return () => { active = false; };
  }, []);

  const playAudio = async () => {
    const word = words[currentIndex];
    const audioUrl = (word as any).audioUrl;

    if (!audioUrl) return;

    try {
      setIsPlaying(true);
      
      if (sound) {
        await sound.unloadAsync();
      }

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
          setIsPlaying(false);
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(false);
    }
  };

  const checkAnswer = () => {
    const word = words[currentIndex];
    const isEnglish = currentLanguage === 'english';
    const correctAnswer = isEnglish 
      ? (word as Word).definition
      : (word as ChineseWord).definition;
    
    const correct = userAnswer.trim().toLowerCase() === correctAnswer.toLowerCase();
    
    setIsCorrect(correct);
    setShowResult(true);
    
    const newScore = {
      correct: score.correct + (correct ? 1 : 0),
      total: score.total + 1
    };
    setScore(newScore);

    if (correct) {
      updateMastery(word.id, Math.min(word.mastery + 1, 5));
    }
  };

  const updateMastery = async (wordId: string, level: number) => {
    await updateWordMastery(wordId, level, currentLanguage);
  };

  const nextQuestion = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer('');
      setShowResult(false);
      if (sound) {
        sound.unloadAsync();
        setSound(null);
      }
      setIsPlaying(false);
    } else {
      setQuizFinished(true);
    }
  };

  const restartQuiz = () => {
    loadWords();
    setUserAnswer('');
    setShowResult(false);
  };

  if (words.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Chưa có từ vựng nào!</Text>
      </View>
    );
  }

  if (quizFinished) {
    const percentage = Math.round((score.correct / score.total) * 100);
    let message = '';
    let emoji = '';
    
    if (percentage >= 90) {
      message = 'Xuất sắc!';
      emoji = '🏆';
    } else if (percentage >= 70) {
      message = 'Giỏi lắm!';
      emoji = '🎉';
    } else if (percentage >= 50) {
      message = 'Khá tốt!';
      emoji = '👍';
    } else {
      message = 'Cố gắng thêm nhé!';
      emoji = '💪';
    }

    return (
      <View style={styles.resultContainer}>
        <Trophy color="#fbbf24" size={80} />
        <Text style={styles.resultTitle}>{message} {emoji}</Text>
        <Text style={styles.resultScore}>
          {score.correct}/{score.total}
        </Text>
        <Text style={styles.resultPercentage}>{percentage}%</Text>
        
        <View style={styles.resultButtons}>
          <TouchableOpacity 
            style={styles.restartButton}
            onPress={restartQuiz}
          >
            <RotateCcw color="#fff" size={20} />
            <Text style={styles.restartButtonText}>Làm lại</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.homeButton}
            onPress={() => router.back()}
          >
            <Text style={styles.homeButtonText}>Về trang chủ</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const word = words[currentIndex];
  const progress = ((currentIndex + 1) / words.length) * 100;
  
  const isEnglish = currentLanguage === 'english';
  const questionText = isEnglish ? (word as Word).definition : (word as ChineseWord).name;
  const answerText = isEnglish ? (word as Word).definition : (word as ChineseWord).definition;
  const pronunciation = isEnglish ? (word as Word).pronunciation : (word as ChineseWord).pronunciation;
  const hasAudio = !!(word as any).audioUrl;

  return (
    <SafeAreaView style={{ flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0, paddingBottom: 1 }}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView 
            ref={scrollRef}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
             <View style={styles.header}>
               <Text style={styles.scoreText}>
                 Điểm: {score.correct}/{score.total}
               </Text>
               <Text style={styles.questionNumber}>
                 Câu {currentIndex + 1}/{words.length}
               </Text>
             </View>

             <View style={styles.progressBar}>
               <View style={[styles.progressFill, { width: `${progress}%` }]} />
             </View>

             <View style={styles.questionContainer}>
               <Text style={styles.questionLabel}>Nghĩa của từ này là gì?</Text>
               <Text style={styles.questionWord}>{questionText}</Text>
               {pronunciation ? (
                 <Text style={styles.pronunciation}>{pronunciation}</Text>
               ) : null}
              
              {hasAudio && (
                <TouchableOpacity 
                  style={[styles.audioButton, isPlaying && styles.audioButtonPlaying]}
                  onPress={playAudio}
                  disabled={isPlaying}
                >
                  <Volume2 color={isPlaying ? '#9ca3af' : '#3b82f6'} size={20} />
                  <Text style={[styles.audioButtonText, isPlaying && styles.audioButtonTextPlaying]}>
                    {isPlaying ? 'Đang phát...' : 'Nghe'}
                  </Text>
                </TouchableOpacity>
              )}
             </View>

             <View style={styles.answerContainer}>
               <TextInput
                 style={[
                   styles.input,
                   showResult && (isCorrect ? styles.inputCorrect : styles.inputWrong)
                 ]}
                 ref={inputRef}
                 value={userAnswer}
                 onChangeText={setUserAnswer}
                 placeholder="Nhập nghĩa tiếng Việt..."
                 editable={!showResult}
                 autoFocus
                 onSubmitEditing={checkAnswer}
               />

               {showResult && (
                 <View style={styles.resultBanner}>
                   {isCorrect ? (
                     <View style={styles.correctBanner}>
                       <Check color="#10b981" size={24} />
                       <Text style={styles.correctText}>Chính xác! 🎉</Text>
                     </View>
                   ) : (
                     <View style={styles.wrongBanner}>
                       <X color="#ef4444" size={24} />
                       <Text style={styles.wrongText}>
                         Đáp án đúng: {answerText}
                       </Text>
                     </View>
                   )}
                 </View>
               )}
             </View>

             <View style={styles.buttons}>
               {!showResult ? (
                 <TouchableOpacity 
                   style={[styles.button, styles.checkButton]}
                   onPress={checkAnswer}
                   disabled={!userAnswer.trim()}
                 >
                   <Text style={styles.buttonText}>Kiểm tra</Text>
                 </TouchableOpacity>
               ) : (
                 <TouchableOpacity 
                   style={[styles.button, styles.nextButton]}
                   onPress={nextQuestion}
                 >
                   <Text style={styles.buttonText}>
                     {currentIndex < words.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}
                   </Text>
                 </TouchableOpacity>
               )}
             </View>
          </ScrollView>
         </TouchableWithoutFeedback>
       </KeyboardAvoidingView>
     </SafeAreaView>
   );
 }

 const styles = StyleSheet.create({
   container: {
     flex: 1,
     backgroundColor: '#f3f4f6',
     paddingLeft: 20,
     paddingRight: 20,

   },
   emptyContainer: {
     flex: 1,
     justifyContent: 'center',
     alignItems: 'center',
     backgroundColor: '#f3f4f6',
   },
   emptyText: {
     fontSize: 18,
     color: '#6b7280',
   },
   header: {
     flexDirection: 'row',
     justifyContent: 'space-between',
     alignItems: 'center',
     marginBottom: 1,
   },
   scoreText: {
     fontSize: 18,
     fontWeight: 'bold',
     color: '#3b82f6',
   },
   questionNumber: {
     fontSize: 16,
     color: '#6b7280',
   },
   progressBar: {
     height: 11,
     backgroundColor: '#e5e7eb',
     borderRadius: 4,
     overflow: 'hidden',
     marginBottom: 12,
   },
   progressFill: {
     height: '100%',
     backgroundColor: '#3b82f6',
   },
   questionContainer: {
     backgroundColor: '#fff',
     padding: 12,
     borderRadius: 16,
     alignItems: 'center',
     marginBottom: 32,
     shadowColor: '#000',
     shadowOffset: { width: 0, height: 2 },
     shadowOpacity: 0.1,
     shadowRadius: 4,
     elevation: 3,
   },
   questionLabel: {
     fontSize: 16,
     color: '#6b7280',
     marginBottom: 16,
   },
   questionWord: {
     fontSize: 36,
     fontWeight: 'bold',
     color: '#1f2937',
     marginBottom: 8,
   },
   pronunciation: {
     fontSize: 18,
     color: '#6b7280',
     fontStyle: 'italic',
     marginBottom: 8,
   },
   audioButton: {
     flexDirection: 'row',
     alignItems: 'center',
     backgroundColor: '#eff6ff',
     paddingHorizontal: 16,
     paddingVertical: 8,
     borderRadius: 20,
     gap: 6,
     marginTop: 8,
   },
   audioButtonPlaying: {
     backgroundColor: '#f3f4f6',
   },
   audioButtonText: {
     fontSize: 14,
     fontWeight: '600',
     color: '#3b82f6',
   },
   audioButtonTextPlaying: {
     color: '#9ca3af',
   },
   answerContainer: {
     flex: 1,
   },
   input: {
     backgroundColor: '#fff',
     borderWidth: 2,
     borderColor: '#d1d5db',
     borderRadius: 12,
     padding: 16,
     fontSize: 18,
     textAlign: 'center',
   },
   inputCorrect: {
     borderColor: '#10b981',
     backgroundColor: '#f0fdf4',
   },
   inputWrong: {
     borderColor: '#ef4444',
     backgroundColor: '#fef2f2',
   },
   resultBanner: {
     marginTop: 16,
   },
   correctBanner: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     backgroundColor: '#f0fdf4',
     padding: 16,
     borderRadius: 12,
     gap: 8,
   },
   correctText: {
     fontSize: 18,
     fontWeight: 'bold',
     color: '#10b981',
   },
   wrongBanner: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'center',
     backgroundColor: '#fef2f2',
     padding: 16,
     borderRadius: 12,
     gap: 8,
   },
   wrongText: {
     fontSize: 16,
     fontWeight: '600',
     color: '#ef4444',
   },
   buttons: {
     marginTop: 'auto',
   },
   button: {
     padding: 18,
     borderRadius: 12,
     alignItems: 'center',
   },
   checkButton: {
     backgroundColor: '#3b82f6',
   },
   nextButton: {
     backgroundColor: '#10b981',
   },
   buttonText: {
     color: '#fff',
     fontSize: 18,
     fontWeight: 'bold',
   },
   resultContainer: {
     flex: 1,
     backgroundColor: '#f3f4f6',
     justifyContent: 'center',
     alignItems: 'center',
     padding: 32,
   },
   resultTitle: {
     fontSize: 32,
     fontWeight: 'bold',
     color: '#1f2937',
     marginTop: 24,
     marginBottom: 16,
   },
   resultScore: {
     fontSize: 48,
     fontWeight: 'bold',
     color: '#3b82f6',
   },
   resultPercentage: {
     fontSize: 24,
     color: '#6b7280',
     marginTop: 8,
   },
   resultButtons: {
     marginTop: 48,
     gap: 12,
     width: '100%',
   },
   restartButton: {
     flexDirection: 'row',
     backgroundColor: '#3b82f6',
     padding: 16,
     borderRadius: 12,
     alignItems: 'center',
     justifyContent: 'center',
     gap: 8,
   },
   restartButtonText: {
     color: '#fff',
     fontSize: 18,
     fontWeight: 'bold',
   },
   homeButton: {
     backgroundColor: '#e5e7eb',
     padding: 16,
     borderRadius: 12,
     alignItems: 'center',
   },
   homeButtonText: {
     color: '#374151',
     fontSize: 18,
     fontWeight: '600',
   },
 });