import type { Context, ESTree, Rule } from '@oxlint/plugins'

const COLOR_UTILITY =
  '(?:bg|text|border|outline|ring|fill|stroke|shadow|from|via|to|decoration|accent|caret|divide)'
const TAILWIND_COLOR =
  '(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}|white|black)'

/** Classes that carry a value of their own instead of a token's, each with one example. */
const RAW_VALUES: readonly RegExp[] = [
  // text-slate-500, bg-black/10
  new RegExp(`\\b${COLOR_UTILITY}-${TAILWIND_COLOR}(?:/\\d+)?(?![\\w-])`),
  // bg-[#f3e8ff], text-[rgb(0,0,0)]
  new RegExp(`\\b${COLOR_UTILITY}-\\[(?:#|rgb|hsl|oklch)[^\\]]*\\]`),
  // text-[13px]
  /\btext-\[\d[^\]]*\]/,
]

export const designTokens = { create: checkFile } satisfies Rule

function checkFile(context: Context) {
  const check = (node: ESTree.Node, text: string) => {
    for (const pattern of RAW_VALUES) {
      const [className] = pattern.exec(text) ?? []
      if (className) context.report({ node, message: formatMessage(className) })
    }
  }

  return {
    Literal: (node: ESTree.Node) => {
      if (node.type === 'Literal' && typeof node.value === 'string') check(node, node.value)
    },
    TemplateElement: (node: ESTree.TemplateElement) => check(node, node.value.raw),
  }
}

function formatMessage(className: string): string {
  return `design-tokens: ${className} has its own value. Fix: use a color or size from src/app.css, or add a token there. See docs/design/design-system.md#color`
}
