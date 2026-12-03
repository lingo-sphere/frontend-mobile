import type { ListeningTabType } from '@/features/practice/types/listening.practice'

export const LISTENING_SUBTYPES: Record<
  ListeningTabType,
  { value: string; vi: string; en: string }[]
> = {
  PART_1: [
    { value: 'SINGLE_PERSON', vi: 'Một người', en: 'Single person' },
    { value: 'MULTIPLE_PEOPLE', vi: 'Nhiều người', en: 'Multiple people' },
    { value: 'OBJECT', vi: 'Đồ vật', en: 'Objects' },
    { value: 'SCENE', vi: 'Khung cảnh', en: 'Scenes' },
  ],
  PART_2: [
    { value: 'WH', vi: 'Câu hỏi Wh-', en: 'Wh- questions' },
    { value: 'YES_NO', vi: 'Câu hỏi Yes/No', en: 'Yes/No questions' },
    { value: 'CHOICE', vi: 'Câu hỏi lựa chọn', en: 'Choice questions' },
    { value: 'TAG', vi: 'Câu hỏi đuôi', en: 'Tag questions' },
    { value: 'REQUEST', vi: 'Yêu cầu / lời mời', en: 'Requests / invitations' },
    { value: 'SUGGEST', vi: 'Đề nghị', en: 'Suggestions' },
  ],
  PART_3: [
    { value: 'BUSINESS', vi: 'Công việc & Kinh doanh', en: 'Business' },
    { value: 'SOCIAL', vi: 'Giao tiếp xã hội', en: 'Social' },
    { value: 'SERVICE', vi: 'Dịch vụ & Mua sắm', en: 'Service' },
    { value: 'TECHNICAL', vi: 'Kỹ thuật', en: 'Technical' },
    { value: 'GENERAL', vi: 'Tổng hợp', en: 'General' },
  ],
  PART_4: [
    { value: 'ANNOUNCEMENT', vi: 'Thông báo', en: 'Announcements' },
    { value: 'NEWS_REPORT', vi: 'Bản tin', en: 'News reports' },
    { value: 'TALK_SPEECH', vi: 'Bài phát biểu', en: 'Speeches' },
    { value: 'ADVERTISEMENT', vi: 'Quảng cáo', en: 'Advertisements' },
    { value: 'INSTRUCTION', vi: 'Hướng dẫn', en: 'Instructions' },
  ],
  DICTATION: [],
  TOPIC: [],
}
