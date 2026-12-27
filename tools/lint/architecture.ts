import path from 'node:path'

import type { Context, ESTree, Plugin } from '@oxlint/plugins'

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

/** Every rule has a section with the same name in this document. */
const RULES_DOCUMENT = 'docs/engineering/boundaries.md'

const DATABASE_PACKAGE = 'idb'
/** vitest is for the tests that sit beside the rules. */
const DOMAIN_PACKAGES: ReadonlySet<string> = new Set(['zod', 'vitest'])

type Violation = Readonly<{ rule: string; problem: string; fix: string }>
type Module = Readonly<{ layer: string; feature: string | undefined; isEntryFile: boolean }>
type ImportNode =
  | ESTree.ImportDeclaration
  | ESTree.ExportNamedDeclaration
  | ESTree.ExportAllDeclaration
  | ESTree.ImportExpression

const plugin = {
  meta: { name: 'klozet' },
  rules: { architecture: { create: checkFile } },
} satisfies Plugin

export default plugin

function checkFile(context: Context) {
  const sourceRoot = findSourceRoot(context.filename)
  if (sourceRoot === undefined) return {}

  const importer = locate(context.filename, sourceRoot)

  const report = (node: ESTree.Node, violation: Violation | undefined) => {
    if (violation) context.report({ node, message: formatMessage(violation) })
  }

  const checkImport = ({ source }: ImportNode) => {
    if (source?.type !== 'Literal' || typeof source.value !== 'string') return

    const importedPath = resolveInSource(source.value, context.filename, sourceRoot)
    const violation = importedPath
      ? findModuleViolation(importer, locate(importedPath, sourceRoot))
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

function findPlacementViolation({ layer, isEntryFile }: Module): Violation | undefined {
  if (isEntryFile || MAY_IMPORT.has(layer)) return undefined

  return {
    rule: 'module-placement',
    problem: `src/${layer}/ is not one of the known folders, so no rule protects it.`,
    fix: `move the file into ${[...MAY_IMPORT.keys()].join(', ')}.`,
  }
}

function findModuleViolation(importer: Module, imported: Module): Violation | undefined {
  if (importer.feature && imported.feature && importer.feature !== imported.feature) {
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

function findSourceRoot(filename: string): string | undefined {
  const marker = `${path.sep}src${path.sep}`
  const position = filename.lastIndexOf(marker)

  return position === -1 ? undefined : filename.slice(0, position + marker.length)
}

function resolveInSource(
  specifier: string,
  importerPath: string,
  sourceRoot: string,
): string | undefined {
  if (specifier.startsWith('@/')) return path.join(sourceRoot, specifier.slice(2))
  if (!specifier.startsWith('.')) return undefined

  return path.resolve(path.dirname(importerPath), specifier)
}

function locate(modulePath: string, sourceRoot: string): Module {
  const [layer = '', ...rest] = path.relative(sourceRoot, modulePath).split(path.sep)

  return {
    layer,
    feature: layer === 'features' ? rest[0] : undefined,
    isEntryFile: rest.length === 0,
  }
}
