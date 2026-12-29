import { readFileSync } from 'node:fs'

import { RuleTester } from 'oxlint/plugins-dev'
import { describe, expect, it } from 'vitest'

import { architecture } from '../../tools/lint/architecture.ts'

RuleTester.describe = describe
RuleTester.it = it

const from = (file: string, code: string) => ({
  name: `${file}: ${code}`,
  filename: `/app/src/${file}`,
  code,
})
const violation = (rule: string) => [
  { message: new RegExp(`^${rule}: .+ Fix: .+ See docs/.+#${rule}$`) },
]

new RuleTester().run('architecture', architecture, {
  valid: [
    from('routes/wardrobe.tsx', "import '@/features/wardrobe/list.tsx'"),
    from('features/wardrobe/list.tsx', "import './item.tsx'"),
    from('features/wardrobe/list.tsx', "import '@/domain/item.ts'"),
    from('data/items.ts', "import 'idb'"),
    from('domain/item.ts', "import 'zod'"),
    from('main.tsx', "import './router.tsx'"),
    from('routes/wardrobe/$itemId/-hooks/use-item.ts', "import '@/data/items.ts'"),
    from('routes/-components/suit-up.tsx', "import '../-hooks/use-day.ts'"),
    from('features/outfit/stage.test.ts', "import './stage.ts'"),
  ],
  invalid: [
    {
      ...from('features/today/outfit.tsx', "import '@/features/wardrobe/list.tsx'"),
      errors: violation('feature-isolation'),
    },
    {
      ...from('features/today/outfit.tsx', "import '../wardrobe/list.tsx'"),
      errors: violation('feature-isolation'),
    },
    {
      ...from('features/today/outfit.tsx', "export * from '@/routes/index.tsx'"),
      errors: violation('layer-direction'),
    },
    {
      ...from('components/card.tsx', "import '@/data/items.ts'"),
      errors: violation('layer-direction'),
    },
    {
      ...from('data/items.ts', "export { a } from '@/features/wardrobe/list.tsx'"),
      errors: violation('layer-direction'),
    },
    {
      ...from('domain/item.ts', "import('../data/items.ts')"),
      errors: violation('layer-direction'),
    },
    { ...from('lib/copy.ts', "import '../router.tsx'"), errors: violation('layer-direction') },
    { ...from('utils/date.ts', 'export const a = 1'), errors: violation('module-placement') },
    { ...from('routes/-use-day.ts', 'export const a = 1'), errors: violation('route-parts') },
    {
      ...from('routes/wardrobe/-lib/sort.ts', 'export const a = 1'),
      errors: violation('route-parts'),
    },
    { ...from('today.browser.test.tsx', 'export {}'), errors: violation('test-placement') },
    { ...from('routes/index.browser.test.tsx', 'export {}'), errors: violation('test-placement') },
    { ...from('features/wardrobe/list.tsx', "import 'idb'"), errors: violation('data-access') },
    { ...from('domain/item.ts', "import 'react'"), errors: violation('pure-domain') },
  ],
})

describe('docs/engineering/boundaries.md', () => {
  const document = readFileSync('docs/engineering/boundaries.md', 'utf8')

  it.each([
    'module-placement',
    'route-parts',
    'test-placement',
    'layer-direction',
    'feature-isolation',
    'data-access',
    'pure-domain',
  ])('explains %s, because its message links there', (rule) => {
    expect(document).toContain(`\n## ${rule}\n`)
  })
})
