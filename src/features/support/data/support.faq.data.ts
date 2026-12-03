// Danh sách dữ liệu câu hỏi thường gặp và phân loại trợ giúp người dùng trên ứng dụng di động.

export interface SupportFaqItem {
  id: string
  category: 'account' | 'learning' | 'toeic' | 'tech'
  questionVi: string
  questionEn: string
  answerVi: string
  answerEn: string
  tags: string[]
}

export interface SupportCategoryTab {
  id: 'all' | 'account' | 'learning' | 'toeic' | 'tech'
  labelVi: string
  labelEn: string
}

export const SUPPORT_CATEGORIES: SupportCategoryTab[] = [
  { id: 'all', labelVi: 'Tất cả', labelEn: 'All' },
  { id: 'account', labelVi: 'Tài khoản & VIP', labelEn: 'Account & VIP' },
  { id: 'learning', labelVi: 'Học tập & Streak', labelEn: 'Study & Streak' },
  { id: 'toeic', labelVi: 'Thi thử TOEIC', labelEn: 'TOEIC Exam' },
  { id: 'tech', labelVi: 'Kỹ thuật & Sự cố', labelEn: 'Tech & Issues' },
]

export const SUPPORT_FAQS: SupportFaqItem[] = [
  {
    id: 'faq-vip-upgrade',
    category: 'account',
    questionVi: 'Làm sao để nâng cấp tài khoản VIP PRO?',
    questionEn: 'How do I upgrade to a VIP PRO account?',
    answerVi: 'Bạn có thể vào tab Hồ sơ hoặc mục Cài đặt và chọn "Nâng cấp VIP PRO", sau đó lựa chọn gói học phù hợp. Hệ thống hỗ trợ thanh toán chuyển khoản quét mã VietQR tự động 24/7 và kích hoạt ngay tức thì.',
    answerEn: 'Go to your Profile or Settings and select "Upgrade to VIP PRO", then choose your preferred plan. The system supports instant 24/7 VietQR bank transfer payments.',
    tags: ['vip', 'pro', 'nâng cấp', 'thanh toán', 'upgrade'],
  },
  {
    id: 'faq-vip-pending',
    category: 'account',
    questionVi: 'Tôi đã thanh toán nhưng chưa thấy tài khoản lên VIP?',
    questionEn: 'I made the payment but my VIP status is not updated yet?',
    answerVi: 'Hệ thống thường kích hoạt VIP tự động sau 1-3 phút kể từ khi ngân hàng báo giao dịch thành công. Nếu quá 5 phút bạn vẫn chưa thấy trạng thái VIP, hãy nhấn nút "Gửi yêu cầu hỗ trợ" bên dưới kèm ảnh biên lai để nhân viên hỗ trợ kích hoạt thủ công ngay.',
    answerEn: 'Activation usually completes within 1-3 minutes. If it takes longer than 5 minutes, please tap "Submit Ticket" with your receipt screenshot for instant assistance.',
    tags: ['vip', 'chưa lên vip', 'lỗi thanh toán', 'giao dịch'],
  },
  {
    id: 'faq-password-reset',
    category: 'account',
    questionVi: 'Làm thế nào để đổi mật khẩu hoặc cập nhật thông tin cá nhân?',
    questionEn: 'How can I change my password or update profile info?',
    answerVi: 'Tại trang Cài đặt hệ thống, bạn có thể nhấn "Đổi mật khẩu" để cập nhật mật khẩu mới, hoặc nhấn "Chỉnh sửa hồ sơ" để thay đổi họ tên, số điện thoại và mục tiêu điểm số TOEIC.',
    answerEn: 'In Settings, tap "Change Password" to set a new password, or tap "Edit Profile" to update your full name, phone number, and TOEIC score target.',
    tags: ['mật khẩu', 'đổi mật khẩu', 'hồ sơ', 'password', 'profile'],
  },
  {
    id: 'faq-streak-rules',
    category: 'learning',
    questionVi: 'Hệ thống tính chuỗi Streak học tập như thế nào?',
    questionEn: 'How does the learning Streak system work?',
    answerVi: 'Chuỗi Streak ghi nhận số ngày liên tiếp bạn có tham gia học tập trên LingoSphere. Bạn chỉ cần hoàn thành ít nhất 1 bài học, bài luyện tập ngắn hoặc ôn flashcard trong ngày để ngọn lửa Streak luôn được thắp sáng.',
    answerEn: 'Streak counts consecutive days you study on LingoSphere. Simply complete at least one lesson, quick practice, or flashcard review daily to keep your flame burning.',
    tags: ['streak', 'chuỗi ngày', 'thắp lửa', 'luyện tập'],
  },
  {
    id: 'faq-streak-freeze',
    category: 'learning',
    questionVi: 'Nếu lỡ quên học 1 ngày thì có bị mất chuỗi Streak không?',
    questionEn: 'Will I lose my Streak if I miss a day?',
    answerVi: 'LingoSphere hỗ trợ cơ chế "Đóng băng Streak (Streak Freeze)". Nếu bạn có sẵn lượt đóng băng, hệ thống sẽ tự động kích hoạt để bảo vệ chuỗi ngày của bạn không bị reset về 0 khi có ngày bận rộn.',
    answerEn: 'LingoSphere provides a "Streak Freeze" mechanism. If you have freezes remaining, the system will automatically protect your streak when you miss a busy day.',
    tags: ['freeze', 'đóng băng', 'mất streak', 'bảo vệ'],
  },
  {
    id: 'faq-srs-vocab',
    category: 'learning',
    questionVi: 'Phương pháp học từ vựng Spaced Repetition (SRS) là gì?',
    questionEn: 'What is the Spaced Repetition (SRS) vocabulary method?',
    answerVi: 'SRS là phương pháp lặp lại ngắt quãng khoa học. Hệ thống tự động tính toán khoảng cách thời gian ôn tập (1 ngày, 3 ngày, 7 ngày, 14 ngày, 30 ngày) dựa trên mức độ ghi nhớ của bạn, giúp khắc sâu từ vựng vào trí nhớ dài hạn mà không bị quá tải.',
    answerEn: 'SRS (Spaced Repetition System) schedules your reviews at optimal intervals (1d, 3d, 7d, 14d, 30d) based on recall accuracy, embedding vocabulary into long-term memory efficiently.',
    tags: ['srs', 'từ vựng', 'flashcard', 'ghi nhớ', 'vocabulary'],
  },
  {
    id: 'faq-toeic-format',
    category: 'toeic',
    questionVi: 'Đề thi thử TOEIC Online có chuẩn cấu trúc ETS mới nhất không?',
    questionEn: 'Do the TOEIC mock tests follow the latest ETS format?',
    answerVi: 'Có. Toàn bộ đề thi trong phòng thi TOEIC Online được xây dựng chuẩn theo định dạng đề ETS mới nhất với 7 Parts (100 câu Nghe & 100 câu Đọc), có bộ đếm giờ chuẩn 120 phút và bảng quy đổi điểm chuẩn xác từ 10 - 990 điểm.',
    answerEn: 'Yes. All mock tests strictly adhere to the latest ETS format with 7 Parts (100 Listening & 100 Reading questions), a standard 120-minute timer, and scaled scoring (10-990).',
    tags: ['toeic', 'đề thi', 'ets', 'format', 'exam'],
  },
  {
    id: 'faq-exam-review',
    category: 'toeic',
    questionVi: 'Tôi có thể xem lại chi tiết đáp án và lời giải sau khi nộp bài không?',
    questionEn: 'Can I review detailed answers and explanations after submitting?',
    answerVi: 'Sau khi hoàn thành bài thi, bạn có thể nhấn "Xem kết quả & Lời giải" hoặc vào mục "Lịch sử kiểm tra & thi thử" trên thanh menu để xem lại toàn bộ câu hỏi, đáp án đúng và phân tích lý thuyết ngữ pháp chi tiết.',
    answerEn: 'After submission, tap "View Results & Explanations" or visit "Exam History" to review all questions, correct answers, transcripts, and grammatical explanations.',
    tags: ['lời giải', 'đáp án', 'lịch sử thi', 'review', 'explanation'],
  },
  {
    id: 'faq-sync-web-mobile',
    category: 'tech',
    questionVi: 'Dữ liệu học tập có được đồng bộ giữa Web và Điện thoại không?',
    questionEn: 'Does study data sync between Web and Mobile?',
    answerVi: 'Có, toàn bộ dữ liệu học tập, tiến độ khóa học, lịch sử thi và chuỗi Streak được lưu trữ thời gian thực trên đám mây. Bạn chỉ cần đăng nhập cùng một tài khoản trên máy tính và điện thoại là dữ liệu sẽ lập tức đồng bộ.',
    answerEn: 'Yes, all your courses progress, streak, vocabulary, and test scores sync in real-time across cloud servers. Simply sign in with the same account on Web and Mobile.',
    tags: ['đồng bộ', 'web', 'mobile', 'sync', 'dữ liệu'],
  },
  {
    id: 'faq-audio-issue',
    category: 'tech',
    questionVi: 'Ứng dụng bị mất âm thanh hoặc không nghe thấy bài Nghe?',
    questionEn: 'The app has no sound or cannot play Listening audios?',
    answerVi: 'Vui lòng kiểm tra: 1) Cần gạt chế độ im lặng (Silent/Mute switch) trên sườn máy; 2) Âm lượng đa phương tiện (Media Volume); 3) Kiểm tra kết nối tai nghe Bluetooth. Nếu vẫn không được, hãy vuốt tắt hẳn app và mở lại.',
    answerEn: 'Please check: 1) Device mute/silent switch on the side; 2) Media volume slider; 3) Bluetooth connections. If the issue persists, kill the app and relaunch.',
    tags: ['âm thanh', 'mất tiếng', 'audio', 'sound', 'nghe'],
  },
  {
    id: 'faq-app-update',
    category: 'tech',
    questionVi: 'Làm thế nào để cập nhật ứng dụng lên phiên bản mới nhất?',
    questionEn: 'How do I update the application to the latest version?',
    answerVi: 'LingoSphere hỗ trợ công nghệ cập nhật ngầm OTA (Over-The-Air). Bạn chỉ cần vào Cài đặt > nhấn "Kiểm tra bản cập nhật", hệ thống sẽ tự động tải phiên bản mới nhất về máy mà không cần cài lại file APK.',
    answerEn: 'LingoSphere supports seamless OTA (Over-The-Air) updates. Open Settings > tap "Check for Updates", and the latest version will download automatically.',
    tags: ['cập nhật', 'update', 'phiên bản', 'ota', 'version'],
  },
]
