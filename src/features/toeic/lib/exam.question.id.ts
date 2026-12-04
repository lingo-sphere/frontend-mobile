// Resolve the question identifier accepted by the TOEIC grading service.
export function getToeicQuestionId(
  question: { id?: unknown; _id?: unknown },
  questionNumber: number,
): string {
  if (typeof question.id === 'string') return question.id
  if (typeof question._id === 'string') return question._id
  return String(questionNumber)
}
