const STALE_AFTER_DAYS = 14
const DAY_MS = 24 * 60 * 60 * 1000

type Plan = Readonly<{ file: string; text: string }>

/** An active plan is stale when nobody updated it for two weeks, or when all its steps are done. */
export function findStalePlans(plans: readonly Plan[], now: Date): string[] {
  return plans.flatMap(({ file, text }) => {
    const updatedOn = readUpdateDate(text)
    if (!updatedOn) return [`${file} has no line \`Last updated: YYYY-MM-DD\`. Add it.`]

    const isFinished = text.includes('- [x]') && !text.includes('- [ ]')
    if (isFinished) return [`${file} has no open steps. Move it to docs/plans/completed/.`]

    const ageInDays = Math.floor((now.getTime() - updatedOn.getTime()) / DAY_MS)
    if (ageInDays > STALE_AFTER_DAYS) {
      return [`${file} was last updated ${ageInDays} days ago. Update it, finish it or drop it.`]
    }

    return []
  })
}

function readUpdateDate(text: string): Date | undefined {
  const [, date] = /^Last updated: (\d{4}-\d{2}-\d{2})$/m.exec(text) ?? []

  return date === undefined ? undefined : new Date(date)
}
