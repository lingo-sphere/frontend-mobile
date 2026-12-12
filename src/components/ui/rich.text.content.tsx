// Component hiển thị nội dung Rich Text HTML thân thiện trên React Native (Light/Dark Mode).

import { useMemo } from 'react'
import { Text, View, type TextStyle } from 'react-native'
import { parseRichTextBlocks, type RichTextBlock, type RichTextSegment } from '@/lib/html.utils'
import { useTheme } from '@/contexts/theme.context'

interface RichTextContentProps {
  html?: string | null
  fallback?: string
  baseFontSize?: number
}

function getBlockTextStyle(
  block: RichTextBlock,
  baseFontSize: number,
  primaryText: string,
  secondaryText: string,
): TextStyle {
  if (block.type === 'h1') {
    return {
      fontSize: baseFontSize + 5,
      lineHeight: (baseFontSize + 5) * 1.4,
      fontWeight: '800',
      color: primaryText,
      textAlign: block.align,
    }
  }
  if (block.type === 'h2') {
    return {
      fontSize: baseFontSize + 3,
      lineHeight: (baseFontSize + 3) * 1.4,
      fontWeight: '800',
      color: primaryText,
      textAlign: block.align,
    }
  }
  if (block.type === 'h3') {
    return {
      fontSize: baseFontSize + 1.5,
      lineHeight: (baseFontSize + 1.5) * 1.45,
      fontWeight: '700',
      color: primaryText,
      textAlign: block.align,
    }
  }
  return {
    fontSize: baseFontSize,
    lineHeight: baseFontSize * 1.6,
    fontStyle: block.type === 'blockquote' ? 'italic' : 'normal',
    color: secondaryText,
    textAlign: block.align,
  }
}

function getSegmentStyle(seg: RichTextSegment): TextStyle {
  const textDecorationLine: TextStyle['textDecorationLine'] =
    seg.underline && seg.strike
      ? 'underline line-through'
      : seg.underline
        ? 'underline'
        : seg.strike
          ? 'line-through'
          : undefined

  return {
    ...(seg.bold ? { fontWeight: '700' as const } : {}),
    ...(seg.italic ? { fontStyle: 'italic' as const } : {}),
    ...(textDecorationLine ? { textDecorationLine } : {}),
    ...(seg.color ? { color: seg.color } : {}),
    ...(seg.backgroundColor ? { backgroundColor: seg.backgroundColor } : {}),
  }
}

export function RichTextContent({
  html,
  fallback,
  baseFontSize = 12.5,
}: RichTextContentProps) {
  const { colors } = useTheme()
  const blocks = useMemo(() => parseRichTextBlocks(html), [html])

  if (blocks.length === 0) {
    if (!fallback) return null
    return (
      <Text
        style={{
          fontSize: baseFontSize,
          lineHeight: baseFontSize * 1.6,
          color: colors.textSecondary,
        }}
      >
        {fallback}
      </Text>
    )
  }

  return (
    <View style={{ gap: 6 }}>
      {blocks.map((block, bIdx) => {
        const blockStyle = getBlockTextStyle(
          block,
          baseFontSize,
          colors.textPrimary,
          colors.textSecondary,
        )

        const contentNode = (
          <Text style={blockStyle}>
            {block.segments.map((seg, sIdx) => (
              <Text key={sIdx} style={getSegmentStyle(seg)}>
                {seg.text}
              </Text>
            ))}
          </Text>
        )

        if (block.type === 'bullet' || block.type === 'ordered') {
          return (
            <View
              key={bIdx}
              style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 6, gap: 6 }}
            >
              <Text
                style={{
                  fontSize: baseFontSize,
                  lineHeight: baseFontSize * 1.6,
                  fontWeight: '700',
                  color: colors.primary,
                }}
              >
                {block.type === 'ordered' ? `${block.index}.` : '•'}
              </Text>
              <View style={{ flex: 1 }}>{contentNode}</View>
            </View>
          )
        }

        if (block.type === 'blockquote') {
          return (
            <View
              key={bIdx}
              style={{
                borderLeftWidth: 3,
                borderLeftColor: colors.primary,
                paddingLeft: 10,
                paddingVertical: 2,
              }}
            >
              {contentNode}
            </View>
          )
        }

        return <View key={bIdx}>{contentNode}</View>
      })}
    </View>
  )
}
