import path from 'node:path'

const ENTRY_DOCUMENT = 'AGENTS.md'
const ENTRY_MAX_LINES = 120

/** Commands of pnpm itself that the documents may name beside the scripts in package.json. */
const PNPM_COMMANDS: ReadonlySet<string> = new Set([
  'add',
  'audit',
  'dlx',
  'exec',
  'install',
  'remove',
])

export type Repository = Readonly<{
  /** Markdown files by path from the repository root. */
  documents: ReadonlyMap<string, string>
  scripts: ReadonlySet<string>
  exists: (file: string) => boolean
}>

type Link = Readonly<{ target: string; anchor: string | undefined }>

type FindProblems = (file: string, text: string, repository: Repository) => string[]

const DOCUMENT_CHECKS: readonly FindProblems[] = [
  findBrokenLinks,
  findUnknownScripts,
  findMissingPaths,
]

/** Every problem names the file, what is wrong and how to fix it. */
export function findDocumentProblems(repository: Repository): string[] {
  const { documents } = repository

  const problemsInDocuments = Array.from(documents, ([file, text]) =>
    DOCUMENT_CHECKS.flatMap((findProblems) => findProblems(file, text, repository)),
  )

  return [
    ...problemsInDocuments.flat(),
    ...findUnreachable(documents),
    ...findOversizedEntry(documents),
  ]
}

function findBrokenLinks(file: string, text: string, { documents, exists }: Repository): string[] {
  return readLinks(file, text).flatMap(({ target, anchor }) => {
    if (!exists(target))
      return [`${file} links to ${target}, which does not exist. Fix: correct or remove the link.`]

    const targetText = documents.get(target)
    if (!anchor || targetText === undefined || readAnchors(targetText).has(anchor)) return []

    return [
      `${file} links to ${target}#${anchor}, which has no such heading. Fix: use one of its headings.`,
    ]
  })
}

function findUnknownScripts(file: string, text: string, { scripts }: Repository): string[] {
  const names = Array.from(
    text.matchAll(/\bpnpm (?:run )?([a-z][a-z0-9:-]*)/g),
    ([, name = '']) => name,
  )

  return names
    .filter((name) => !scripts.has(name) && !PNPM_COMMANDS.has(name))
    .map(
      (name) =>
        `${file} names \`pnpm ${name}\`, which package.json does not have. Fix: name an existing script.`,
    )
}

/** A path in backticks is a promise that the file is there. Placeholders such as `<name>` are not. */
function findMissingPaths(file: string, text: string, { exists }: Repository): string[] {
  const paths = Array.from(
    text.matchAll(/`((?:src|docs|scripts|tests|tools|public)\/[^`\s]*)`/g),
    ([, name = '']) => name,
  )

  return paths
    .filter((name) => !/[<>*{}]/.test(name) && !exists(name))
    .map(
      (name) =>
        `${file} names ${name}, which does not exist. Fix: correct the path or remove the sentence.`,
    )
}

function findUnreachable(documents: ReadonlyMap<string, string>): string[] {
  const reached = new Set<string>()
  const waiting = [ENTRY_DOCUMENT]

  for (let file = waiting.pop(); file !== undefined; file = waiting.pop()) {
    const text = documents.get(file)
    if (text === undefined || reached.has(file)) continue

    reached.add(file)
    waiting.push(...readLinks(file, text).map(({ target }) => target))
  }

  return [...documents.keys()]
    .filter((file) => !reached.has(file))
    .map(
      (file) =>
        `${file} cannot be reached from ${ENTRY_DOCUMENT}. Fix: link it from the nearest index, or delete it.`,
    )
}

function findOversizedEntry(documents: ReadonlyMap<string, string>): string[] {
  const lineCount = documents.get(ENTRY_DOCUMENT)?.trimEnd().split('\n').length ?? 0
  if (lineCount <= ENTRY_MAX_LINES) return []

  return [
    `${ENTRY_DOCUMENT} has ${lineCount} lines and may have ${ENTRY_MAX_LINES}. Fix: move details into docs/ and link them.`,
  ]
}

function readLinks(file: string, text: string): Link[] {
  const targets = Array.from(
    withoutCode(text).matchAll(/\]\(([^)\s]+)\)/g),
    ([, target = '']) => target,
  )

  return targets
    .filter((target) => !/^[a-z]+:/.test(target))
    .map((target) => {
      const [relativePath = '', anchor] = target.split('#')

      return {
        target:
          relativePath === '' ? file : path.posix.join(path.posix.dirname(file), relativePath),
        anchor,
      }
    })
}

/** Headings as GitHub turns them into anchors. */
function readAnchors(text: string): Set<string> {
  const headings = Array.from(
    withoutCode(text).matchAll(/^#+ (.+)$/gm),
    ([, heading = '']) => heading,
  )

  return new Set(
    headings.map((heading) =>
      heading
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{N}\s_-]/gu, '')
        .trim()
        .replaceAll(' ', '-'),
    ),
  )
}

function withoutCode(text: string): string {
  return text.replaceAll(/^```.*?^```$/gms, '')
}
