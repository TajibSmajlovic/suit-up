import { expect, test } from 'vitest'

import { newItemDraft } from '@/domain/item-draft.ts'
import { itemIdSchema, wardrobeIdSchema } from '@/domain/item.ts'
import type { DescribedProperty } from '@/domain/package.ts'

import { checkText } from './check-text.ts'

const id = itemIdSchema.parse('3f0c9a52-7d1e-4b86-9c1f-2a6e58d4b713')
const wardrobeId = wardrobeIdSchema.parse('9d2b7c64-0f3a-4e51-8a7d-51c3e0b6f824')
const belt = { ...newItemDraft(id, wardrobeId), type: 'belt' } as const

test.each<{ unsure: DescribedProperty[]; text: string }>([
  { unsure: [], text: 'Tap a property to change it.' },
  // A belt has no warmth, so nobody can check it.
  { unsure: ['warmth'], text: 'Tap a property to change it.' },
  { unsure: ['name', 'warmth'], text: 'The AI is not sure about 1 property.' },
  { unsure: ['name', 'material'], text: 'The AI is not sure about 2 properties.' },
])('about a belt with doubts in $unsure: $text', ({ unsure, text }) => {
  expect(checkText({ draft: belt, unsure })).toBe(text)
})
