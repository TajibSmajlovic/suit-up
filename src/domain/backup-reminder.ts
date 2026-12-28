/** Fewer than this are quick to add again. */
const ITEMS_WORTH_A_BACKUP = 10
/** What would be lost with the phone is then at most a month of history and new clothes. */
const MOST_DAYS_WITHOUT_BACKUP = 30

type LastBackup = {
  itemCount: number
  /** Nothing when there was never one. */
  daysSince: number | undefined
}

export function needsBackup({ itemCount, daysSince }: LastBackup): boolean {
  if (daysSince === undefined) return itemCount >= ITEMS_WORTH_A_BACKUP

  return itemCount > 0 && daysSince >= MOST_DAYS_WITHOUT_BACKUP
}
