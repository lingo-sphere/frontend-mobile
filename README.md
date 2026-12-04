# 📱 LingoSphere — Mobile App

<div align="center">

[![Expo](https://img.shields.io/badge/Expo-v57.0-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![React Native](https://img.shields.io/badge/React_Native-0.86-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![NativeWind](https://img.shields.io/badge/NativeWind-v4.2-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://www.nativewind.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**Cross-platform iOS and Android mobile application providing a fluid, on-the-go English mastery experience with offline vocabulary drills and native TOEIC audio simulation.**

[Web App](https://lingosphere.online) • [Admin Console](https://admin.lingosphere.online) • [API Service](https://api.lingosphere.online)

</div>

---

## 📖 Overview

**LingoSphere Mobile** is the dedicated iOS & Android mobile companion for LingoSphere learners. Built with **Expo SDK 57**, **React Native 0.86**, **Expo Router**, and **NativeWind (Tailwind CSS)**, it delivers a high-performance native experience optimized for handheld learning.

Whether commuting, waiting in line, or doing a quick study session before bed, users can practice vocabulary flashcards with gesture controls, take bite-sized TOEIC listening tests with native audio controls, chat with our AI conversational tutor, and maintain their daily study streak seamlessly.

---

## ✨ Key Features

- **🎧 Native High-Fidelity Audio & Video**:
  - Leverages native `expo-audio` and `expo-video` modules for low-latency playback of TOEIC listening sections and course video lectures.
  - Background audio playback and lock-screen playback controls.
- **🃏 Gesture-Driven Spaced Repetition (SRS)**:
  - Swipeable, physics-based flashcard review powered by **React Native Reanimated** and **Gesture Handler**.
  - Intelligent spacing algorithm that prioritizes difficult vocabulary while reinforcing mastered words.
- **📝 Mobile-Optimized TOEIC Exam Studio**:
  - Compact, ergonomic test-taking layout tailored for smartphones.
  - Instant question navigation, audio looping, timer countdown, and detailed answer explanations.
- **🤖 Mobile AI Conversation Companion**:
  - On-the-go AI speech and text dialogue practice with real-time feedback on pronunciation and grammar.
- **🔒 Encrypted Credential Security**:
  - Secure hardware-backed storage for authentication tokens using **Expo SecureStore** with biometric unlock readiness.
- **⚡ Offline First & Fast Caching**:
  - Intelligent data caching with `@tanstack/react-query` and `@react-native-async-storage/async-storage` for offline card reviews and study logs.
- **🔔 Real-Time Live Sync**:
  - Live socket connection (`socket.io-client`) synchronizes study streaks, rank changes, and notifications in real time across web and mobile.
- **✨ Modern Glassmorphic UI**:
  - Translucent native blur and glass aesthetics via `expo-glass-effect`, fluid light/dark mode transitions, and safe-area harmony.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Framework** | [Expo SDK 57](https://expo.dev/) (Managed Workflow) + [Expo Router](https://docs.expo.dev/router/introduction/) |
| **Runtime** | [React Native 0.86](https://reactnative.dev/) + [React 19](https://react.dev/) |
| **Language** | [TypeScript 6](https://www.typescriptlang.org/) |
| **Styling** | [NativeWind v4](https://www.nativewind.dev/) (Tailwind CSS for React Native) |
| **Gestures & Animation** | [React Native Reanimated v4](https://docs.swmansion.com/react-native-reanimated/) + [React Native Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/) |
| **Audio & Video Engine** | `expo-audio` + `expo-video` + `expo-image` |
| **Data Fetching & Cache** | [TanStack React Query v5](https://tanstack.com/query/latest) + [Axios](https://axios-http.com/) |
| **Offline Storage** | `@react-native-async-storage/async-storage` |
| **Hardware & Security** | `expo-secure-store`, `expo-crypto`, `expo-device` |
| **Authentication** | `expo-auth-session` + `expo-web-browser` (Google Sign-In for iOS & Android) |
| **Icons** | `lucide-react-native` + `react-native-svg` |
| **Internationalization** | [i18next](https://www.i18next.com/) + `react-i18next` |

---

## 📁 Project Structure

```text
frontend-mobile/
├── assets/                 # App icons, splash screens, and adaptive Android icons
├── src/
│   ├── app/                # Expo Router file-based navigation (routes, tabs, stacks)
│   ├── components/         # Reusable mobile UI components (Buttons, Cards, Inputs, Modals)
│   ├── config/             # App configuration and environment variable bindings
│   ├── features/           # Domain-driven feature modules
│   │   ├── ai-learning/    # AI conversational practice screen and chat bubble components
│   │   ├── auth/           # Login, Registration, Google OAuth, and SecureStore token management
│   │   ├── cart/           # Course purchasing and order summary views
│   │   ├── community/      # Study groups, discussion threads, and peer comment interactions
│   │   ├── courses/        # Video lecture player, syllabus index, and downloadable attachments
│   │   ├── leaderboard/    # Global and weekly learner ranking standings
│   │   ├── notes/          # Personal student bookmarks, vocabulary tags, and notes
│   │   ├── notifications/  # Push notification handling and in-app alert lists
│   │   ├── practice/       # Quick quizzes, fill-in-the-blank, and grammar drills
│   │   ├── progress/       # Daily streak heatmaps, XP meters, and completion statistics
│   │   ├── toeic/          # Timed TOEIC test rooms with native audio streaming
│   │   ├── upgrade/        # Subscription tier comparisons and upgrade flows
│   │   ├── user/           # Learner profile settings, avatar picker, and target score
│   │   └── vocabulary/     # Interactive flashcards with gesture-based flipping
│   ├── i18n/               # Multi-language configuration and localized string files
│   ├── lib/                # Axios instance, SecureStore wrapper, token refresh interceptors
│   ├── services/           # Typed REST API service layers communicating with the Gateway
│   ├── styles/             # Global styling utilities and theme variables
│   └── types/              # TypeScript types, navigation parameters, and API response schemas
├── .env.example            # Environment variables blueprint
├── app.json                # Expo application configuration and plugins manifest
├── babel.config.js         # Babel compiler configuration with NativeWind preset
├── metro.config.js         # Metro bundler configuration with NativeWind CSS support
├── package.json            # Project dependencies and Expo scripts
├── tailwind.config.js      # Tailwind CSS design system tokens
└── tsconfig.json           # TypeScript configuration
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
- **Node.js**: `v20.x` or `v22.x` (LTS recommended)
- **Expo Go App**: Installed on your physical device ([iOS App Store](https://apps.apple.com/app/expo-go/id982107779) / [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)), or
- **Simulators**: Xcode (iOS Simulator on macOS) or Android Studio (Android Virtual Device).

### 1. Installation

Clone the repository and install all dependencies:

```bash
git clone https://github.com/your-org/lingo-sphere.git
cd lingo-sphere/frontend-mobile
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root of `frontend-mobile` based on `.env.example`:

```bash
cp .env.example .env
```

Fill in the environment variables:

```env
# Public API Gateway Endpoint (ensure physical device can reach this address, or use your local LAN IP)
EXPO_PUBLIC_API_BASE_URL=https://api.lingosphere.online
EXPO_PUBLIC_WEB_BASE_URL=https://lingosphere.online

# Google OAuth Client IDs for native mobile platforms
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-google-ios-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-google-android-client-id.apps.googleusercontent.com
```

### 3. Launch Development Server

Start Expo with cache clearance:

```bash
npm run dev
```

To run with an ngrok tunnel (recommended when testing on physical devices across different networks):

```bash
npm run dev:tunnel
```

Scan the displayed QR code with your camera (iOS) or the Expo Go app (Android).

---

## 📦 Scripts & Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts Expo dev server with cache reset (`expo start -c`). |
| `npm run dev:tunnel` | Starts Expo dev server using an ngrok tunnel for remote physical device testing. |
| `npm run android` | Launches the app directly on a connected Android device or emulator. |
| `npm run ios` | Launches the app directly on the iOS Simulator (macOS required). |
| `npm run web` | Previews the web build of the Expo app in your browser. |
| `npm run lint` | Runs ESLint verification (`expo lint`). |

---

## 📱 Building & Production Release (EAS)

To build native binary packages (APK / AAB for Android, IPA for iOS), use **Expo Application Services (EAS Build)**:

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Login to your Expo account
eas login

# Configure and trigger cloud builds
eas build --platform android --profile preview
eas build --platform ios --profile preview
```

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for complete details.

<div align="center">
  <sub>Built with ❤️ by the LingoSphere Engineering Team.</sub>
</div>
