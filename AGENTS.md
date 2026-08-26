# 📱 LingoSphere Frontend Mobile - Architecture, Coding Standards & Mobile Guide

> **Tài liệu chuẩn kỹ thuật Frontend Mobile:** Hướng dẫn kiến trúc, quy chuẩn đặt tên biến, cấu trúc tệp tin, phong cách viết component React Native / Flutter, kết nối API Gateway và lộ trình phát triển ứng dụng di động cho Học viên LingoSphere (`frontend-mobile`).

---

## 🛠️ 1. Định Hướng Công Nghệ & Tiêu Chuẩn Kỹ Thuật

* **Framework đề xuất:** React Native (Expo SDK 52+) hoặc Flutter 3.x
* **State Management:** Zustand / TanStack Query
* **Lưu trữ bảo mật:** `expo-secure-store` / `flutter_secure_storage` (Lưu cặp `access_token` & `refresh_token` qua phần cứng Keychain/Keystore)
* **Kết nối Mạng:** Axios Client kết nối với API Gateway `http://<LAN_IP>:8080`

---

## 🏷️ 2. Quy Chuẩn Đặt Tên & Cấu Trúc File (Mobile Standards)

* **Screens:** `PascalCaseScreen.tsx` (ví dụ: `HomeScreen.tsx`, `FlashcardScreen.tsx`, `ToeicExamScreen.tsx`).
* **Components:** `PascalCase.tsx` (ví dụ: `AudioPlayerBar.tsx`, `SwipeableCard.tsx`, `AnswerPalette.tsx`).
* **Navigators:** `PascalCaseNavigator.tsx` (ví dụ: `RootNavigator.tsx`, `BottomTabNavigator.tsx`).
* **Hooks:** `camelCase.ts` có tiền tố `use*` (ví dụ: `useAudioRecorder.ts`, `useSrsReview.ts`).

---

## 📂 3. Cấu Trúc Thư Mục Đề Xuất

```
frontend-mobile/
├── src/
│   ├── components/           # UI Components (Buttons, Cards, Modals, AudioBar)
│   ├── screens/              # Các màn hình chính:
│   │   ├── auth/             # Đăng nhập, Đăng ký, Đăng nhập Sinh trắc học (FaceID / Vân tay)
│   │   ├── dashboard/        # Trang chủ: Streak, Mục tiêu ngày, Khóa học đang học
│   │   ├── vocabulary/       # Thẻ Flashcard SRS (Cử chỉ vuốt chạm Swipe gestures)
│   │   ├── practice/         # Luyện Nghe Dictation, Luyện Nói ghi âm, Luyện Viết
│   │   ├── toeic/            # Phòng thi TOEIC di động (Audio phát ngầm, Floating Palette A-B-C-D)
│   │   ├── ai-tutor/         # Cửa sổ chat nổi với Gia sư AI (Nhập liệu bằng giọng nói Voice Input)
│   │   ├── leaderboard/      # Bảng xếp hạng học viên tuần / tháng
│   │   └── profile/          # Hồ sơ học viên, Thống kê XP, Cài đặt thông báo
│   ├── navigation/           # Bottom Tab Navigator & Stack Navigator
│   ├── services/             # Tầng API kết nối Gateway (Auth, User, Vocab, Practice, TOEIC, AI)
│   ├── store/                # Zustand stores (useAuthStore, useExamStore)
│   ├── hooks/                # Custom hooks
│   └── types/                # Strict TypeScript Types
├── assets/                   # Icon, Hình ảnh, Âm thanh hiệu ứng
└── app.json                  # Cấu hình Expo Bundle & Quyền truy cập Micro/Audio
```

---

## 🌟 4. Các Tính Năng Trọng Tâm Trên Di Động (Mobile-First)

### 4.1. Thẻ Học Từ Vựng Flashcard SRS Vuốt Chạm (Swipe Gestures)
* **Chạm (Tap):** Lật thẻ 3D xem phiên âm IPA và audio phát âm US/UK.
* **Vuốt Trái (Swipe Left):** Chưa thuộc (Again - $q=1$).
* **Vuốt Phải (Swipe Right):** Đã thuộc tốt (Good - $q=4$).
* **Vuốt Lên (Swipe Up):** Quá dễ (Easy - $q=5$).
* Tự động gửi kết quả ôn tập lên `POST /vocabulary/srs/review` của backend.

### 4.2. Phòng Thi TOEIC Di Động (Mobile Exam Room)
* Trình phát Audio nghe chuẩn ETS hỗ trợ chạy nền, tua lại 5 giây.
* Thanh chọn đáp án nhanh cố định ở cạnh dưới màn hình (Floating Answer Palette) giúp học viên thao tác thuận tiện bằng 1 tay.

### 4.3. Gia Sư AI Tương Tác Giọng Nói (Voice AI Tutor)
* Nhấn giữ micro để nói câu hỏi bằng tiếng Anh -> Gửi tới `POST /ai/chat` (kết nối Google Gemini 3.1 Flash Lite) -> Phản hồi sư phạm nhanh chóng trong **1.5s - 2.1s**.

---

## 🔌 5. Bộ API Endpoint Tương Thích

Toàn bộ 213 endpoints được tài liệu hóa đầy đủ trong file:
[`backend/LingoSphere_API_Collection.postman_collection.json`](file:///d:/lingo-sphere/backend/LingoSphere_API_Collection.postman_collection.json)
