import { RuleTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'

import { disabledRules } from '../../tools/lint/disabled-rules.ts'

RuleTester.describe = describe
RuleTester.it = it

const errors = [{ message: /^disabled-rules: .+ Fix: .+ See docs\/.+#when-you-change-it$/ }]

new RuleTester().run('disabled-rules', disabledRules, {
  valid: [
    '// oxlint-disable-next-line no-console -- The log is what this script is for.\nconsole.log(1)',
    '// The line below may disable a rule.\nconsole.log(1)',
  ],
  invalid: [
    { code: '// oxlint-disable-next-line no-console\nconsole.log(1)', errors },
    { code: '/* eslint-disable no-console */\nconsole.log(1)', errors },
  ],
})
