// app/_layout.tsx - FIXED WITH DEEP LINKING

import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

export default function RootLayout() {
  // Debug deep linking
  useEffect(() => {
    const subscription = Linking.addEventListener('url', (event) => {
      console.log('📱 Deep link received:', event.url);
    });

    // Check initial URL
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('📱 Initial URL:', url);
      }
    });

    return () => subscription.remove();
  }, []);
  
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#3b82f6',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen 
          name="index" 
          options={{ title: 'Vocab Master' }} 
        />
        <Stack.Screen 
          name="add-word" 
          options={{ 
            title: 'Thêm từ mới',
            presentation: 'modal'
          }} 
        />
        <Stack.Screen 
          name="word-list" 
          options={{ title: 'Danh sách từ' }} 
        />
        <Stack.Screen 
          name="flashcard" 
          options={{ title: 'Flashcard' }} 
        />
        <Stack.Screen 
          name="quiz" 
          options={{ title: 'Kiểm tra' }} 
        />
        <Stack.Screen 
          name="widget-settings" 
          options={{ title: 'Cài đặt Widget' }} 
        />
        
        {/* Widget Detail Screen - Deep linking target */}
        <Stack.Screen 
          name="widget-detail" 
          options={{ title: 'Chi tiết từ' }} 
        />
        
        <Stack.Screen 
          name="language-select" 
          options={{ 
            title: 'Chọn ngôn ngữ',
            headerShown: false 
          }} 
        />
        <Stack.Screen 
          name="settings" 
          options={{ title: 'Cài đặt' }} 
        />
        <Stack.Screen 
          name="browse-chinese" 
          options={{ title: 'Từ vựng HSK' }} 
        />
      </Stack>
    </>
  );
}