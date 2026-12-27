import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import * as z from 'zod'

export const STATE_FOLDER = path.resolve('.agent')
export const LOG_FILE = path.join(STATE_FOLDER, 'runtime.log')

const MANIFEST_FILE = path.join(STATE_FOLDER, 'runtime.json')

const runtimeSchema = z.object({
  pid: z.int().positive(),
  url: z.url(),
  startedAt: z.iso.datetime(),
})

export type Runtime = z.infer<typeof runtimeSchema>

/** Each checkout runs its own Vite, so its absolute path tells our process from any other. */
export const VITE = path.resolve('node_modules/vite/bin/vite.js')

export function readRuntime(): Runtime | undefined {
  let manifest: string
  try {
    manifest = readFileSync(MANIFEST_FILE, 'utf8')
  } catch {
    return undefined
  }

  return runtimeSchema.parse(JSON.parse(manifest))
}

export function saveRuntime(runtime: Runtime): void {
  writeFileSync(MANIFEST_FILE, `${JSON.stringify(runtime, undefined, 2)}\n`)
}

export function forgetRuntime(): void {
  rmSync(MANIFEST_FILE, { force: true })
}

/** The system reuses process ids, so a live id alone does not prove that the process is ours. */
export function isRunning({ pid }: Runtime): boolean {
  try {
    return execFileSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }).includes(
      VITE,
    )
  } catch {
    return false
  }
}
