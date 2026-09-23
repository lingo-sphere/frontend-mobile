// Định nghĩa Query Keys cho module AI Learning
export const aiKeys = {
  all: ['ai'] as const,
  quota: () => [...aiKeys.all, 'quota'] as const,
}
