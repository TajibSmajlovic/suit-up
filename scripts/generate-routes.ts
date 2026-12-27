/** Rebuilds src/routeTree.gen.ts from the files in src/routes. The dev server does the same. */
import { Generator, getConfig } from '@tanstack/router-generator'

const root = process.cwd()

await new Generator({ config: getConfig({}, root), root }).run()
