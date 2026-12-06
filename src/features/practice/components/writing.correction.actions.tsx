// Thao tác trên từng lỗi Writing: luyện chủ điểm ngữ pháp và lưu từ vựng vào Sổ tay (đồng bộ với Web).
import { useState } from 'react'
import { Text, TouchableOpacity } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import { SpeakingVocabularySaveSheet } from '@/features/practice/components/speaking.vocabulary.save.sheet'
import { speakingGrammarService } from '@/features/practice/services/speaking.grammar.service'
import type { SpeakingWordTarget } from '@/features/practice/services/speaking.vocabulary.service'

const OBJECT_ID = /^[a-f\d]{24}$/i

export function WritingCorrectionActions({
  submissionId,
  error,
}: {
  submissionId: string
  error: { type?: string; original: string; correction: string }
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const userId = useAuthStore((s) => s.user?.user_id)
  const [target, setTarget] = useState<SpeakingWordTarget | null>(null)
  const isVocab = error.type === 'SPELLING' || error.type === 'VOCABULARY'

  // Dùng chung query với SpeakingGrammarActions, nên chỉ gọi mạng một lần cho cả bài.
  const source = useQuery({
    queryKey: ['writing-grammar', userId, submissionId],
    queryFn: () => speakingGrammarService.source(submissionId, 'WRITING'),
    enabled: Boolean(userId && OBJECT_ID.test(submissionId)),
    staleTime: 30_000,
    retry: 1,
  })

  if (!userId || !OBJECT_ID.test(submissionId)) return null

  if (error.type === 'GRAMMAR')
    return (
      <SpeakingGrammarActions
        kind="WRITING"
        attemptId={submissionId}
        issue={{ turn_number: 0, category: 'GRAMMAR', original: error.original, corrected: error.correction }}
      />
    )

  if (!isVocab) return null
  const vocabulary = source.data?.vocabulary_targets?.find(
    (row) => row.original === error.original && row.corrected === error.correction,
  )
  if (!vocabulary) return null

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() =>
          setTarget({
            source_kind: 'WRITING',
            attempt_id: submissionId,
            turn_number: vocabulary.index,
            word: vocabulary.word,
          })
        }
        className="flex-row items-center justify-center gap-1.5 py-2 rounded-xl border border-primary/30 bg-primary/5"
      >
        <Text className="text-xs font-bold text-primary">
          {vi ? `Lưu “${vocabulary.word}” vào Sổ tay` : `Save “${vocabulary.word}” to notebook`}
        </Text>
      </TouchableOpacity>
      <SpeakingVocabularySaveSheet target={target} onClose={() => setTarget(null)} />
    </>
  )
}
