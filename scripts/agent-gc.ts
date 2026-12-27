/** Lists what has gone stale in this checkout. It only reports: nothing is deleted or changed. */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { findStalePlans } from './lib/plans.ts'
import { isRunning, readRuntime } from './lib/runtime.ts'

const ACTIVE_PLANS = 'docs/plans/active'

const plans = readdirSync(ACTIVE_PLANS)
  .filter((name) => name.endsWith('.md'))
  .map((name) => path.join(ACTIVE_PLANS, name))
  .map((file) => ({ file, text: readFileSync(file, 'utf8') }))

const findings = [...findStalePlans(plans, new Date()), ...findLeftoverRuntime()]

if (findings.length === 0) console.log('Nothing to clean up.')
for (const finding of findings) console.log(`- ${finding}`)

function findLeftoverRuntime(): string[] {
  const runtime = readRuntime()
  if (!runtime) return []

  return isRunning(runtime)
    ? [
        `A server runs at ${runtime.url} since ${runtime.startedAt}. Stop it with \`pnpm agent:stop\`.`,
      ]
    : ['.agent/runtime.json points to a server that is gone. Clear it with `pnpm agent:stop`.']
}
