import { openQuestions, type ImportedItem } from '@/domain/review.ts'
import { copy } from '@/lib/copy.ts'

/** What stands above the form with an item that an AI has described. */
export function checkText(item: ImportedItem): string {
  const { length } = openQuestions(item)

  return length > 0 ? copy.review.checkText(length) : copy.itemForm.editText
}
