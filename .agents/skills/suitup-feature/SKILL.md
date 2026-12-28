---
name: suitup-feature
description: Build or change behavior in SuitUp. Use for a new feature, screen, item property, stored data, import, suggestion rule or bug fix.
---

# Build a feature

## 1. Find the rule

Open the product document for the behavior from [the overview](../../../docs/product/overview.md) and the phase
in [the plan](../../../docs/plans/active/v1.md). Write down in one or two sentences what the owner will be able to
do and what proves it.

When the documents do not answer a question about the product, ask the owner. Technical choices are yours.

Done when: every behavior you are about to build has a rule or an answer, and you know which ones are only
proposals.

## 2. Build from the inside out

Skip the layers that the change does not touch.

1. **`src/domain/`**: the rule as a pure function with a test beside it. Start with the types, so that a
   wrong state cannot be written.
2. **`src/data/`**: a query with `queryOptions`, or a write in one transaction. Changing what is stored means
   reading [Data safety](../../../docs/engineering/data-safety.md) first. Whatever comes from outside gets a
   [mock beside it](../../../docs/engineering/harness.md#real-and-mock-data).
3. **`src/features/<name>/`**: components that take plain values and callbacks. Texts go to `src/lib/copy.ts`.
4. **`src/routes/`**: read with `useSuspenseQuery`, put features together. The root route loads the clothes, the
   wardrobes and the plan before any screen. What only one screen needs, it loads in its own `loader`. State that
   Back should undo goes in the address, parsed with zod in `validateSearch`.

`src/routes/wardrobe/index.tsx` with `src/features/wardrobe/` and `src/data/items.ts` is the example to follow.
For anything visible, use the skill `suitup-design` too.

Add a shadcn component with `pnpm dlx shadcn@latest add <name>` and fit it to the design tokens.

Run `pnpm check` after each layer. Done when: it passes, and a test fails if you break the new rule.

## 3. Show that it works

Follow the skill `suitup-verify`. Done when: `pnpm verify` passes and you used the feature in the running app.

## 4. Leave the documents true

Update the product document, tick or extend the plan with today's date, add a
[decision](../../../docs/decisions.md) when a choice would surprise the next reader, and add known gaps to
[technical debt](../../../docs/plans/tech-debt.md).

Done when: nothing in `docs/` contradicts the code you leave behind.
