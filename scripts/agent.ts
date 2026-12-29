/** Runs one development server with mock clothes for this checkout: `start`, `logs` and `stop`. */
import { spawn } from 'node:child_process'
import { mkdirSync, openSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'

import { CHECKOUT_NUMBER, PORT_COUNT } from './lib/checkout.ts'
import {
  forgetRuntime,
  isRunning,
  LOG_FILE,
  readRuntime,
  saveRuntime,
  STATE_FOLDER,
  VITE,
  type Runtime,
} from './lib/runtime.ts'

const FIRST_PORT = 5200
const START_TIMEOUT_MS = 20_000
const STOP_TIMEOUT_MS = 5000
const POLL_MS = 100
const LOG_LINES = 200

const COMMANDS = new Map<string, () => void | Promise<void>>([
  ['start', start],
  ['logs', printLogs],
  ['stop', stop],
])

const command = COMMANDS.get(process.argv[2] ?? '')
if (command) await command()
else fail('Use one of: pnpm agent:start, pnpm agent:logs, pnpm agent:stop.')

async function start(): Promise<void> {
  const current = readRuntime()
  if (current && isRunning(current)) {
    announce(current, 'already running')
    return
  }

  mkdirSync(STATE_FOLDER, { recursive: true })
  const port = await findFreePort()
  const log = openSync(LOG_FILE, 'w')
  const options = ['--mode', 'mock', '--port', String(port), '--strictPort']
  const server = spawn(process.execPath, [VITE, ...options], {
    detached: true,
    stdio: ['ignore', log, log],
  })
  if (server.pid === undefined) fail('The server could not start.')

  const runtime: Runtime = {
    pid: server.pid,
    url: `http://localhost:${port}`,
    startedAt: new Date().toISOString(),
  }
  saveRuntime(runtime)

  const isReady = await waitUntil(() => responds(runtime.url), START_TIMEOUT_MS)
  if (!isReady) {
    await stop()
    fail(`The server did not answer in time. Its log:\n${readLog()}`)
  }

  server.unref()
  announce(runtime, 'ready')
}

async function stop(): Promise<void> {
  const runtime = readRuntime()

  if (runtime && isRunning(runtime)) {
    process.kill(runtime.pid)
    const hasStopped = await waitUntil(() => !isRunning(runtime), STOP_TIMEOUT_MS)
    if (!hasStopped) fail(`Process ${runtime.pid} did not stop.`)

    console.log(`Stopped ${runtime.url}`)
  } else {
    console.log('Nothing is running for this checkout.')
  }

  forgetRuntime()
}

function printLogs(): void {
  console.log(readLog())
}

function announce({ url }: Runtime, state: string): void {
  console.log(`Agent runtime ${state} at ${url}`)
  console.log(`It shows mock clothes. Empty wardrobe: ${url}/wardrobe?mock=empty`)
}

function readLog(): string {
  try {
    return readFileSync(LOG_FILE, 'utf8').trimEnd().split('\n').slice(-LOG_LINES).join('\n')
  } catch {
    return 'There is no log yet. Start the server with `pnpm agent:start`.'
  }
}

/**
 * The browser keeps a wardrobe per address, and the address includes the port. A checkout therefore
 * asks for the same port every time, so its wardrobe survives a restart and no other checkout sees it.
 */
async function findFreePort(): Promise<number> {
  for (let offset = 0; offset < PORT_COUNT; offset += 1) {
    const port = FIRST_PORT + ((CHECKOUT_NUMBER + offset) % PORT_COUNT)
    // oxlint-disable-next-line no-await-in-loop -- The first free port ends the search.
    if (await isFree(port)) return port
  }

  throw new Error('No free port was found.')
}

function isFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createServer()
    probe.once('error', () => resolve(false))
    probe.listen(port, 'localhost', () => probe.close(() => resolve(true)))
  })
}

async function responds(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok
  } catch {
    return false
  }
}

async function waitUntil(
  isDone: () => boolean | Promise<boolean>,
  timeoutMs: number,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs

  while (Date.now() < deadline) {
    // oxlint-disable-next-line no-await-in-loop -- Polling waits for one attempt before the next.
    if (await isDone()) return true
    // oxlint-disable-next-line no-await-in-loop -- The pause between two attempts.
    await wait(POLL_MS)
  }

  return false
}

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}
