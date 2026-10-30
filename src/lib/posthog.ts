// Cấu hình SDK PostHog và tiện ích tracking sự kiện học tập cho ứng dụng di động LingoSphere.

import PostHog from 'posthog-react-native';

export type PostHogProperties = Parameters<PostHog['capture']>[1];

export const POSTHOG_KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY;
export const POSTHOG_HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST;

export const posthog = POSTHOG_KEY
  ? new PostHog(POSTHOG_KEY, {
      host: POSTHOG_HOST,
      captureAppLifecycleEvents: true,
      enableSessionReplay: false,
    })
  : null;

export function identifyUser(user: {
  user_id?: string;
  email?: string;
  full_name?: string;
  role?: string;
}): void {
  if (!posthog) return;
  const userId = user.user_id;
  if (!userId) return;

  posthog.identify(userId, {
    email: user.email || '',
    name: user.full_name || '',
    role: user.role || 'STUDENT',
    app_platform: 'mobile',
  });
}

export function resetUser(): void {
  if (!posthog) return;
  posthog.reset();
}

export function trackEvent(eventName: string, properties?: PostHogProperties): void {
  if (!posthog) return;
  posthog.capture(eventName, properties);
}

export function trackScreen(screenName: string, properties?: PostHogProperties): void {
  if (!posthog) return;
  posthog.screen(screenName, properties);
}

export const Analytics = {
  examSubmitted: (data: {
    examId: string;
    examTitle?: string;
    totalScore?: number;
    durationSeconds?: number;
  }) => {
    trackEvent('exam_submitted', data);
  },

  vocabSessionCompleted: (data: {
    deckId?: string;
    cardsReviewed: number;
    accuracyRate?: number;
    durationSeconds?: number;
  }) => {
    trackEvent('vocab_session_completed', data);
  },

  lessonStarted: (data: {
    courseId: string;
    courseTitle?: string;
    lessonId: string;
    lessonTitle?: string;
  }) => {
    trackEvent('lesson_started', data);
  },

  aiTutorAsked: (data: {
    topic?: string;
    messageLength?: number;
    responseTimeMs?: number;
  }) => {
    trackEvent('ai_tutor_asked', data);
  },

  userLoggedIn: (data: {
    method: string;
  }) => {
    trackEvent('user_logged_in', data);
  },

  userRegistered: (data: {
    method: string;
  }) => {
    trackEvent('user_registered', data);
  },
};

export default posthog;
