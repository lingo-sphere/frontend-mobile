// Tiện ích trích xuất văn bản thuần và phân tích nội dung HTML Rich Text cho React Native.

const HTML_ENTITY_MAP: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
}

export interface RichTextSegment {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  color?: string
  backgroundColor?: string
}

export interface RichTextBlock {
  type: 'paragraph' | 'h1' | 'h2' | 'h3' | 'bullet' | 'ordered' | 'blockquote'
  index?: number
  align?: 'left' | 'center' | 'right' | 'justify'
  segments: RichTextSegment[]
}

function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(?:nbsp|amp|lt|gt|quot|#39|#x27);/gi,
    (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] ?? entity,
  )
}

export function hasHtmlMarkup(value?: string | null): boolean {
  if (!value) return false
  return /<\/?[a-z][\s\S]*?>/i.test(value)
}

export function stripHtmlTags(html?: string | null): string {
  if (!html) return ''
  return decodeHtmlEntities(
    html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, ' ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function parseStyleColors(rawAttrs: string): {
  color?: string
  backgroundColor?: string
  align?: 'left' | 'center' | 'right' | 'justify'
} {
  const result: {
    color?: string
    backgroundColor?: string
    align?: 'left' | 'center' | 'right' | 'justify'
  } = {}

  const styleMatch = rawAttrs.match(/style\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
  if (styleMatch) {
    const styleVal = styleMatch[1] ?? styleMatch[2] ?? ''
    for (const part of styleVal.split(';')) {
      const idx = part.indexOf(':')
      if (idx <= 0) continue
      const prop = part.slice(0, idx).trim().toLowerCase()
      const val = part.slice(idx + 1).trim()
      if (prop === 'color' && val) result.color = val
      else if (prop === 'background-color' && val) result.backgroundColor = val
      else if (
        prop === 'text-align' &&
        (val === 'left' || val === 'center' || val === 'right' || val === 'justify')
      ) {
        result.align = val
      }
    }
  }

  const alignClass = rawAttrs.match(/ql-align-(center|right|justify)/i)
  if (alignClass && !result.align) {
    const val = alignClass[1].toLowerCase()
    if (val === 'center' || val === 'right' || val === 'justify') {
      result.align = val
    }
  }

  return result
}

function parseInlineSegments(innerHtml: string): RichTextSegment[] {
  const segments: RichTextSegment[] = []
  const styleStack: Array<Partial<RichTextSegment>> = []

  const tokenRegex = /(<\/?[a-zA-Z0-9]+(?:\s+[^>]*)?>)|([^<]+)/g
  let match: RegExpExecArray | null = tokenRegex.exec(innerHtml)

  while (match) {
    const tagToken = match[1]
    const textToken = match[2]

    if (tagToken) {
      const tagMatch = tagToken.match(/^<(\/?)([a-zA-Z0-9]+)([^>]*)>$/)
      if (tagMatch) {
        const isClosing = Boolean(tagMatch[1])
        const tag = tagMatch[2].toLowerCase()
        const attrs = tagMatch[3] || ''

        if (tag === 'br') {
          segments.push({ text: '\n' })
        } else if (isClosing) {
          styleStack.pop()
        } else {
          const next: Partial<RichTextSegment> = {}
          if (tag === 'strong' || tag === 'b') next.bold = true
          if (tag === 'em' || tag === 'i') next.italic = true
          if (tag === 'u') next.underline = true
          if (tag === 's' || tag === 'strike') next.strike = true
          const { color, backgroundColor } = parseStyleColors(attrs)
          if (color) next.color = color
          if (backgroundColor) next.backgroundColor = backgroundColor
          styleStack.push(next)
        }
      }
    } else if (textToken) {
      const decoded = decodeHtmlEntities(textToken)
      if (decoded) {
        const merged: RichTextSegment = { text: decoded }
        for (const layer of styleStack) {
          if (layer.bold) merged.bold = true
          if (layer.italic) merged.italic = true
          if (layer.underline) merged.underline = true
          if (layer.strike) merged.strike = true
          if (layer.color) merged.color = layer.color
          if (layer.backgroundColor) merged.backgroundColor = layer.backgroundColor
        }
        segments.push(merged)
      }
    }

    match = tokenRegex.exec(innerHtml)
  }

  return segments
}

export function parseRichTextBlocks(html?: string | null): RichTextBlock[] {
  if (!html) return []
  const cleaned = html
    .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .trim()
  if (!cleaned) return []

  if (!hasHtmlMarkup(cleaned)) {
    return cleaned.split(/\r?\n/).map((line) => ({
      type: 'paragraph',
      segments: [{ text: line }],
    }))
  }

  const blocks: RichTextBlock[] = []
  const blockRegex = /<(h[1-3]|p|blockquote|ul|ol)([^>]*)>([\s\S]*?)<\/\1>/gi
  let match: RegExpExecArray | null = blockRegex.exec(cleaned)

  while (match) {
    const tag = match[1].toLowerCase()
    const attrs = match[2] || ''
    const inner = match[3] || ''
    const { align } = parseStyleColors(attrs)

    if (tag === 'ul' || tag === 'ol') {
      const liRegex = /<li([^>]*)>([\s\S]*?)<\/li>/gi
      let liMatch: RegExpExecArray | null = liRegex.exec(inner)
      let orderIndex = 1
      while (liMatch) {
        const liAttrs = liMatch[1] || ''
        const liInner = liMatch[2] || ''
        const liAlign = parseStyleColors(liAttrs).align ?? align
        const dataListMatch = liAttrs.match(/data-list\s*=\s*(?:"(bullet|ordered)"|'(bullet|ordered)')/i)
        const dataListType = (dataListMatch?.[1] ?? dataListMatch?.[2])?.toLowerCase()
        const isOrdered = dataListType ? dataListType === 'ordered' : tag === 'ol'
        const segments = parseInlineSegments(liInner)
        if (segments.some((s) => s.text.trim().length > 0)) {
          blocks.push({
            type: isOrdered ? 'ordered' : 'bullet',
            index: isOrdered ? orderIndex : undefined,
            align: liAlign,
            segments,
          })
          orderIndex = isOrdered ? orderIndex + 1 : 1
        }
        liMatch = liRegex.exec(inner)
      }
    } else {
      const segments = parseInlineSegments(inner)
      if (segments.some((s) => s.text.trim().length > 0)) {
        const blockType: RichTextBlock['type'] =
          tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'blockquote'
            ? tag
            : 'paragraph'
        blocks.push({
          type: blockType,
          align,
          segments,
        })
      }
    }

    match = blockRegex.exec(cleaned)
  }

  if (blocks.length === 0) {
    const fallback = stripHtmlTags(cleaned)
    if (fallback) {
      blocks.push({ type: 'paragraph', segments: [{ text: fallback }] })
    }
  }

  return blocks
}
