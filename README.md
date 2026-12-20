# VocabApp

An Expo and React Native vocabulary app for Vietnamese speakers learning English or Chinese. Save words, review flashcards, then quiz yourself on the selected language.

## Local setup

Run `npm ci`, then `npm start` and open a compatible development build. Use `npm run android` with an Android development environment or `npm run ios` on macOS with Xcode.

## Verification

Run `npm test` for TypeScript and ESLint. For a device check, save distinct words in both languages. Open Quiz with Chinese selected, verify only Chinese entries appear, play audio where available and restart the quiz. Switch to English and reopen Quiz to check that the saved language is respected.

The quiz reads settings before loading the word list. Audio cleanup runs separately so changing sound does not reload the quiz.
