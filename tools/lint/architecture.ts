import path from 'node:path'

import type { Context, ESTree, Rule } from '@oxlint/plugins'

/** The folders of src/, from top to bottom, and what each may import. */
const MAY_IMPORT = new Map<string, readonly string[]>([
  ['routes', ['routes', 'features', 'components', 'data', 'domain', 'lib', 'assets']],
  ['features', ['features', 'components', 'data', 'domain', 'lib', 'assets']],
  ['components', ['components', 'lib', 'assets']],
  ['data', ['data', 'domain', 'lib', 'assets']],
  ['domain', ['domain']],
  ['lib', ['lib']],
  ['assets', []],
])

/** The router makes a screen of every file in routes/, unless a name on its path starts with a dash. */
const ROUTE_FOLDERS: ReadonlySet<string> = new Set(['-components', '-hooks'])

/** Every rule has a section with the same name in this document. */
const RULES_DOCUMENT = 'docs/engineering/boundaries.md'

const DATABASE_PACKAGE = 'idb'
/** vitest is for the tests that sit beside the rules. */
const DOMAIN_PACKAGES: ReadonlySet<string> = new Set(['zod', 'vitest'])

type Violation = Readonly<{ rule: string; problem: string; fix: string }>
type SourceFile = Readonly<{ path: string; root: string }>
type Module = Readonly<{
  layer: string
  /** The path inside the layer. */
  rest: readonly string[]
  feature: string | undefined
  isEntryFile: boolean
}>
type ImportNode =
  | ESTree.ImportDeclaration
  | ESTree.ExportNamedDeclaration
  | ESTree.ExportAllDeclaration
  | ESTree.ImportExpression

export const architecture = { create: checkFile } satisfies Rule

function checkFile(context: Context) {
  const file = findSourceFile(context.filename)
  if (file === undefined) return {}

  const importer = locate(file)

  const report = (node: ESTree.Node, violation: Violation | undefined) => {
    if (violation) context.report({ node, message: formatMessage(violation) })
  }

  const checkImport = ({ source }: ImportNode) => {
    if (source?.type !== 'Literal' || typeof source.value !== 'string') return

    const imported = resolveInSource(source.value, file)
    const violation = imported
      ? findModuleViolation(importer, locate(imported))
      : findPackageViolation(importer, source.value)

    report(source, violation)
  }

  return {
    Program: (node: ESTree.Program) => report(node, findPlacementViolation(importer)),
    ImportDeclaration: checkImport,
    ExportNamedDeclaration: checkImport,
    ExportAllDeclaration: checkImport,
    ImportExpression: checkImport,
  }
}

function findPlacementViolation({ layer, rest, isEntryFile }: Module): Violation | undefined {
  const name = rest.at(-1) ?? layer
  const testsScreen = isEntryFile || layer === 'routes'
  if (testsScreen && name.includes('.test.')) {
    return {
      rule: 'test-placement',
      problem: `${name} tests a whole screen, or it is not beside the code that it tests.`,
      fix: 'move it to tests/screens/, or beside the one file that it tests.',
    }
  }

  if (!isEntryFile && !MAY_IMPORT.has(layer)) {
    return {
      rule: 'module-placement',
      problem: `src/${layer}/ is not one of the known folders, so no rule protects it.`,
      fix: `move the file into ${[...MAY_IMPORT.keys()].join(', ')}.`,
    }
  }

  return layer === 'routes' ? findRoutePartViolation(rest) : undefined
}

function findRoutePartViolation(rest: Module['rest']): Violation | undefined {
  const hidden = rest.find((part) => part.startsWith('-'))
  if (hidden === undefined) return undefined

  const isFolder = hidden !== rest.at(-1)
  if (isFolder && ROUTE_FOLDERS.has(hidden)) return undefined

  return {
    rule: 'route-parts',
    problem: `${hidden} is not a screen, and not in one of the two folders for what screens share.`,
    fix: 'move a hook or a loader to -hooks/, and a component to -components/ or to its feature.',
  }
}

function findModuleViolation(importer: Module, imported: Module): Violation | undefined {
  const areBothFeatures = importer.feature !== undefined && imported.feature !== undefined
  if (areBothFeatures && importer.feature !== imported.feature) {
    return {
      rule: 'feature-isolation',
      problem: `the ${importer.feature} feature imports from the ${imported.feature} feature.`,
      fix: 'combine both in a route, or move the shared rule to domain/ and shared UI to components/.',
    }
  }

  const allowedLayers = MAY_IMPORT.get(importer.layer)
  if (!allowedLayers || allowedLayers.includes(imported.layer)) return undefined

  return {
    rule: 'layer-direction',
    problem: `${importer.layer}/ may not import ${imported.isEntryFile ? 'an entry file' : `${imported.layer}/`}.`,
    fix: 'pass the value in from the layer above, or move the code to the layer that needs it.',
  }
}

function findPackageViolation({ layer }: Module, specifier: string): Violation | undefined {
  if (layer === 'domain' && !DOMAIN_PACKAGES.has(specifier)) {
    return {
      rule: 'pure-domain',
      problem: `domain/ may not use the package ${specifier}.`,
      fix: 'keep the rule a plain function in domain/ and call the package from data/ or a feature.',
    }
  }

  if (layer !== 'data' && specifier === DATABASE_PACKAGE) {
    return {
      rule: 'data-access',
      problem: 'only data/ may open the database.',
      fix: 'add a query or a write function in data/ and call that.',
    }
  }

  return undefined
}

function formatMessage({ rule, problem, fix }: Violation): string {
  return `${rule}: ${problem} Fix: ${fix} See ${RULES_DOCUMENT}#${rule}`
}

function findSourceFile(filename: string): SourceFile | undefined {
  const marker = `${path.sep}src${path.sep}`
  const position = filename.lastIndexOf(marker)
  if (position === -1) return undefined

  return { path: filename, root: filename.slice(0, position + marker.length) }
}

function resolveInSource(specifier: string, importer: SourceFile): SourceFile | undefined {
  const { root } = importer
  if (specifier.startsWith('@/')) return { path: path.join(root, specifier.slice(2)), root }
  if (!specifier.startsWith('.')) return undefined

  return { path: path.resolve(path.dirname(importer.path), specifier), root }
}

function locate(file: SourceFile): Module {
  const [layer = '', ...rest] = path.relative(file.root, file.path).split(path.sep)

  return {
    layer,
    rest,
    feature: layer === 'features' ? rest[0] : undefined,
    isEntryFile: rest.length === 0,
  }
}
