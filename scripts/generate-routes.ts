/**
 * Rebuilds src/routeTree.gen.ts from the files in src/routes, as the dev server does.
 * With `--check` it fails when the file was out of date.
 */
import { readFileSync } from 'node:fs'

import { Generator, getConfig } from '@tanstack/router-generator'

const ROUTE_TREE = 'src/routeTree.gen.ts'

const root = process.cwd()
const before = readFileSync(ROUTE_TREE, 'utf8')

await new Generator({ config: getConfig({}, root), root }).run()

const wasStale = readFileSync(ROUTE_TREE, 'utf8') !== before

if (process.argv.includes('--check') && wasStale) {
  console.error(`${ROUTE_TREE} was out of date. Fix: it is rebuilt now, so keep the new version.`)
  process.exitCode = 1
}
