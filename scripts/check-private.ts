/** Checks that no file is in the repository against .gitignore, which keeps the owner's photos and backups out. */
import { execFileSync } from 'node:child_process'

const files = execFileSync('git', ['ls-files', '--cached', '--ignored', '--exclude-standard'], {
  encoding: 'utf8',
})

if (files !== '') {
  console.error(
    `.gitignore keeps these files out of the repository:\n${files}` +
      'Fix: take them out with `git rm --cached`. Name a picture in .gitignore only when it is not private.',
  )
  process.exitCode = 1
}
