import { RuleTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'

import { designTokens } from '../../tools/lint/design-tokens.ts'

RuleTester.describe = describe
RuleTester.it = it

const button = (className: string) => ({
  name: className,
  filename: '/app/src/components/button.tsx',
  code: `const button = '${className}'`,
})
const reports = (className: string) => ({
  ...button(`flex ${className}`),
  errors: [
    { message: new RegExp(`^design-tokens: .+ has its own value. Fix: .+ See docs/.+#color$`) },
  ],
})

new RuleTester().run('design-tokens', designTokens, {
  valid: [
    button('bg-primary text-muted-foreground drop-shadow-garment'),
    button('text-title scale-[0.97] grid-cols-[auto_1fr]'),
    button('light-blue-shirt'),
  ],
  invalid: [
    reports('text-slate-500'),
    reports('hover:bg-black/10'),
    reports('border-white'),
    reports('bg-[#f3e8ff]'),
    reports('text-[rgb(0,0,0)]'),
    reports('text-[13px]'),
    {
      name: 'a template',
      filename: '/app/src/components/button.tsx',
      code: 'const button = `flex ${size} bg-red-600`',
      errors: 1,
    },
  ],
})
