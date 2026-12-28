import type { Plugin } from '@oxlint/plugins'

import { architecture } from './architecture.ts'
import { designTokens } from './design-tokens.ts'

/** The rules that only this app has. .oxlintrc.json turns them on. */
export default {
  meta: { name: 'suitup' },
  rules: { architecture, 'design-tokens': designTokens },
} satisfies Plugin
