// Component phân tích và hiển thị nội dung định dạng Markdown sạch sẽ cho phản hồi văn bản của AI trên thiết bị di động.
import React from 'react'
import { View, Text } from 'react-native'

interface MarkdownTextProps {
  content: string
  baseTextColor?: string
  fontSize?: number
}

function renderInlineFormattedText(rawText: string, baseColor: string) {
  const parts: React.ReactNode[] = []
  const tokenRegex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g
  const tokens = rawText.split(tokenRegex)

  tokens.forEach((token, index) => {
    if (!token) return

    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      const boldText = token.slice(2, -2)
      parts.push(
        <Text key={index} className="font-extrabold text-textPrimary">
          {boldText}
        </Text>
      )
    } else if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      const italicText = token.slice(1, -1)
      parts.push(
        <Text key={index} className="italic">
          {italicText}
        </Text>
      )
    } else if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      const codeText = token.slice(1, -1)
      parts.push(
        <Text key={index} className="font-mono bg-surfaceSubtle px-1 rounded text-primary font-bold">
          {codeText}
        </Text>
      )
    } else {
      parts.push(
        <Text key={index} style={{ color: baseColor }}>
          {token}
        </Text>
      )
    }
  })

  return parts
}

export function MarkdownText({ content, baseTextColor = '#0f172a', fontSize = 13 }: MarkdownTextProps) {
  if (!content) return null

  const lines = content.split('\n')

  return (
    <View className="gap-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim()

        if (!trimmed) {
          return <View key={idx} className="h-1" />
        }

        if (trimmed.startsWith('### ')) {
          const headerText = trimmed.replace(/^###\s+/, '')
          return (
            <Text key={idx} className="text-xs font-black text-primary mt-1 mb-0.5">
              {headerText}
            </Text>
          )
        }

        if (trimmed.startsWith('## ')) {
          const headerText = trimmed.replace(/^##\s+/, '')
          return (
            <Text key={idx} className="text-[13px] font-black text-primary mt-1 mb-0.5">
              {headerText}
            </Text>
          )
        }

        if (trimmed.startsWith('# ')) {
          const headerText = trimmed.replace(/^#\s+/, '')
          return (
            <Text key={idx} className="text-sm font-black text-primary mt-1.5 mb-1">
              {headerText}
            </Text>
          )
        }

        if (trimmed.startsWith('> ')) {
          const quoteText = trimmed.replace(/^>\s+/, '')
          return (
            <View key={idx} className="border-l-2 border-primary/60 pl-2.5 my-0.5">
              <Text className="text-xs italic text-textSecondary leading-relaxed">
                {renderInlineFormattedText(quoteText, '#475569')}
              </Text>
            </View>
          )
        }

        const bulletMatch = trimmed.match(/^([*•-]|\d+\.)\s+(.+)$/)
        if (bulletMatch) {
          const prefix = bulletMatch[1].endsWith('.') ? bulletMatch[1] : '•'
          const itemText = bulletMatch[2]
          return (
            <View key={idx} className="flex-row items-start gap-1.5 pl-1 my-0.5">
              <Text className="text-xs font-extrabold text-primary leading-relaxed">
                {prefix}
              </Text>
              <Text className="text-xs flex-1 leading-relaxed" style={{ fontSize, color: baseTextColor }}>
                {renderInlineFormattedText(itemText, baseTextColor)}
              </Text>
            </View>
          )
        }

        return (
          <Text key={idx} className="leading-relaxed" style={{ fontSize, color: baseTextColor }}>
            {renderInlineFormattedText(trimmed, baseTextColor)}
          </Text>
        )
      })}
    </View>
  )
}
