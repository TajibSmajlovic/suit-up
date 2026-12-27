/** Checks that the documents still describe this repository. The rules are in lib/docs.ts. */
import { existsSync, globSync, readFileSync } from 'node:fs'

import * as z from 'zod'

import { findDocumentProblems } from './lib/docs.ts'

const packageSchema = z.object({ scripts: z.record(z.string(), z.string()) })

const files = globSync(['*.md', 'docs/**/*.md', '.agents/skills/*/SKILL.md'])
const { scripts } = packageSchema.parse(JSON.parse(readFileSync('package.json', 'utf8')))

const problems = findDocumentProblems({
  documents: new Map(files.map((file) => [file, readFileSync(file, 'utf8')])),
  scripts: new Set(Object.keys(scripts)),
  exists: existsSync,
})

for (const problem of problems) console.error(problem)
if (problems.length > 0) process.exitCode = 1
