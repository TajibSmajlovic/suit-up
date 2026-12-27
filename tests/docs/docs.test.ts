import { expect, test } from 'vitest'

import { findDocumentProblems } from '../../scripts/lib/docs.ts'

const HEALTHY = {
  'AGENTS.md': 'Run `pnpm check`. Read [the rules](docs/rules.md#pure-domain).',
  'docs/rules.md': '## `pure-domain`\nThe rules live in `src/domain/item.ts`.',
}

test('documents that match the repository have no problems', () => {
  expect(check(HEALTHY)).toEqual([])
})

test.for([
  {
    problem: 'a link to a missing file',
    documents: { 'docs/rules.md': '## `pure-domain`\n[Old page](old.md)' },
    expected: 'docs/rules.md links to docs/old.md, which does not exist.',
  },
  {
    problem: 'a link to a missing heading',
    documents: { 'docs/rules.md': '## Something else' },
    expected: 'AGENTS.md links to docs/rules.md#pure-domain, which has no such heading.',
  },
  {
    problem: 'a script that does not exist',
    documents: { 'docs/rules.md': '## `pure-domain`\nRun `pnpm deploy`.' },
    expected: 'docs/rules.md names `pnpm deploy`, which package.json does not have.',
  },
  {
    problem: 'a path that does not exist',
    documents: { 'docs/rules.md': '## `pure-domain`\nSee `src/old.ts`.' },
    expected: 'docs/rules.md names src/old.ts, which does not exist.',
  },
  {
    problem: 'a document nobody links to',
    documents: { 'docs/forgotten.md': 'Hello' },
    expected: 'docs/forgotten.md cannot be reached from AGENTS.md.',
  },
  {
    problem: 'an entry document that grew too long',
    documents: { 'AGENTS.md': `${HEALTHY['AGENTS.md']}\n${'line\n'.repeat(120)}` },
    expected: 'AGENTS.md has 121 lines and may have 120.',
  },
])('$problem is reported', ({ documents, expected }) => {
  expect(check({ ...HEALTHY, ...documents })).toEqual([expect.stringContaining(expected)])
})

function check(documents: Record<string, string>): string[] {
  const files = new Map(Object.entries(documents))

  return findDocumentProblems({
    documents: files,
    scripts: new Set(['check']),
    exists: (file) => files.has(file) || file === 'src/domain/item.ts',
  })
}
