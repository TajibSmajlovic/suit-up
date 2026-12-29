/**
 * `check` runs every fast check at once. `full` adds the production build and its tests.
 * CI runs `code`, `screens` and `production` on a machine each, which together are `full`.
 * A passing step prints one line, a failing step prints its whole output.
 */
import { spawn } from 'node:child_process'
import { performance } from 'node:perf_hooks'

type Step = Readonly<{ name: string; command: readonly string[]; hint: string }>
type StepResult = Readonly<{ step: Step; passed: boolean; seconds: number; output: string }>

const pnpm = (...args: string[]) => ['pnpm', '--silent', ...args]

/** The other steps read this file, so it comes first. */
const ROUTES: Step = {
  name: 'routes',
  command: ['node', 'scripts/generate-routes.ts', '--check'],
  hint: 'Run it again: the route tree is rebuilt now.',
}

const CODE: readonly Step[] = [
  { name: 'format', command: pnpm('format:check'), hint: 'Run `pnpm format`.' },
  {
    name: 'lint',
    command: pnpm('lint'),
    hint: 'Follow the Fix in each message. Never turn a rule off to pass.',
  },
  { name: 'types', command: pnpm('typecheck'), hint: 'Fix the types instead of casting.' },
  {
    name: 'unused',
    command: pnpm('unused'),
    hint: 'Delete what nothing uses, or stop exporting it.',
  },
  { name: 'docs', command: pnpm('docs:check'), hint: 'Follow the Fix in each message.' },
  { name: 'private', command: pnpm('private:check'), hint: 'Follow the Fix in the message.' },
  {
    name: 'rules',
    command: pnpm('test', '--project', 'node'),
    hint: 'Run one file with `pnpm test path/to/file`.',
  },
]

const SCREENS: Step = {
  name: 'screens',
  command: pnpm('test', '--project', 'browser'),
  hint: 'Run one file with `pnpm test path/to/file`.',
}

const BUILD: Step = {
  name: 'build',
  command: pnpm('build'),
  hint: 'Reproduce it with `pnpm build`.',
}

const PRODUCTION: Step = {
  name: 'production',
  // A trace slows every test down, and only CI has no other way to look at a failure.
  command: pnpm('test:e2e', ...(process.env['CI'] ? [] : ['--trace', 'off'])),
  hint: 'Run `pnpm test:e2e` to keep a trace of the failure in test-results/.',
}

/** What runs at once in each part. The tests of the production build follow when it is built. */
const PARTS = new Map<string | undefined, readonly Step[]>([
  ['code', CODE],
  ['screens', [SCREENS]],
  ['production', [BUILD]],
  ['check', [...CODE, SCREENS]],
  ['full', [...CODE, SCREENS, BUILD]],
])

const steps = PARTS.get(process.argv[2])
if (!steps) throw new Error(`Name a part: ${[...PARTS.keys()].join(', ')}.`)

const startedAt = performance.now()

const results = [await run(ROUTES), ...(await Promise.all(steps.map(run)))]
const buildPassed = results.some(({ step, passed }) => step === BUILD && passed)
if (buildPassed) results.push(await run(PRODUCTION))

const failures = results.filter(({ passed }) => !passed)
for (const { step, output } of failures) {
  console.log(`\n── ${step.name} failed ──\n${output.trim()}\n→ ${step.hint}`)
}

const names = failures.map(({ step }) => step.name).join(', ')
console.log(
  `\n${failures.length === 0 ? 'All checks passed' : `Failed: ${names}`} (${since(startedAt)} s)`,
)
process.exitCode = failures.length === 0 ? 0 : 1

async function run(step: Step): Promise<StepResult> {
  const stepStartedAt = performance.now()
  const { exitCode, output } = await execute(step.command)
  const passed = exitCode === 0
  const seconds = since(stepStartedAt)

  console.log(`${passed ? '✓' : '✗'} ${step.name} (${seconds} s)`)

  return { step, passed, seconds, output }
}

function execute([file = '', ...args]: readonly string[]) {
  return new Promise<{ exitCode: number | null; output: string }>((resolve, reject) => {
    const child = spawn(file, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''

    const collect = (chunk: Buffer) => {
      output += chunk.toString()
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)

    child.once('error', reject)
    child.once('close', (exitCode) => resolve({ exitCode, output }))
  })
}

function since(start: number): number {
  return Math.round((performance.now() - start) / 100) / 10
}
