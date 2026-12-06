// Văn bản Reading cho Mobile: chạm vào từ bất kỳ để tra từ, hỗ trợ chỗ trống [n] của Part 6.

import { Fragment } from 'react'
import { Text, type TextStyle } from 'react-native'
import { useTheme } from '@/contexts/theme.context'
import { cleanReadingWord } from '@/features/practice/components/reading.word.lookup.sheet'
import { splitPart6Blanks } from '@/features/practice/lib/reading.display'

interface BlankState {
  number: number
  label: string
  focused: boolean
  answered: boolean
}

export function ReadingRichText({
  text,
  style,
  onWordPress,
  blanks,
  onBlankPress,
}: {
  text: string
  style?: TextStyle
  onWordPress?: (word: string) => void
  /** Có truyền hàm này thì [n] được hiển thị như ô trống tương tác (Part 6). */
  blanks?: (blankNumber: number) => BlankState
  onBlankPress?: (blankNumber: number) => void
}) {
  const { colors, isDark } = useTheme()
  const segments = blanks ? splitPart6Blanks(text) : [{ type: 'text' as const, value: text }]
  return (
    <Text style={style}>
      {segments.map((segment, index) => {
        if (segment.type === 'blank') {
          const state = blanks!(segment.number)
          const color = state.focused
            ? '#FFFFFF'
            : state.answered
              ? colors.success
              : isDark
                ? '#FBBF24'
                : '#92400E'
          return (
            <Text
              key={`blank-${index}`}
              accessibilityRole="button"
              onPress={() => onBlankPress?.(segment.number)}
              style={{
                fontWeight: '800',
                color,
                backgroundColor: state.focused
                  ? colors.primary
                  : state.answered
                    ? 'rgba(16,185,129,0.14)'
                    : 'rgba(245,158,11,0.18)',
              }}
            >
              {` [${segment.number}] ${state.label} `}
            </Text>
          )
        }
        return segment.value.split(/(\s+)/).map((token, tokenIndex) => {
          const word = cleanReadingWord(token)
          if (!word || !onWordPress || word.length < 2) {
            return <Fragment key={`t-${index}-${tokenIndex}`}>{token}</Fragment>
          }
          return (
            <Text key={`t-${index}-${tokenIndex}`} onPress={() => onWordPress(word)}>
              {token}
            </Text>
          )
        })
      })}
    </Text>
  )
}
