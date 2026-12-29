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

Skip the layers that the change does not touch. A new capability gets a folder of its own in `src/features/`, and the
rest goes where this list says. Lint reports a file in the wrong place.

1. **`src/domain/`**: the rule as a pure function with a test beside it. Start with the types, so that a
   wrong state cannot be written.
2. **`src/data/`**: a query with `queryOptions`, or a write in one transaction. Changing what is stored means
   reading [Data safety](../../../docs/engineering/data-safety.md) first. Whatever comes from outside gets a
   [mock beside it](../../../docs/engineering/harness.md#real-and-mock-data).
3. **`src/features/<name>/`**: components that take plain values and callbacks, one capability in each folder. Texts go
   to `src/lib/copy.ts`.
4. **`src/routes/`**: read with `useSuspenseQuery`, put features together. The root route loads the clothes, the
   wardrobes and the plan before any screen. What only one screen needs, it loads in its own `loader`. State that
   Back should undo goes in the address, parsed with zod in `validateSearch`.
   - A file here is a screen. What several screens share goes to `-hooks/` (hooks and loaders) or `-components/` (parts
     that need more than one feature), in the folder that holds those screens.
     [Route parts](../../../docs/engineering/boundaries.md#route-parts) says where a new part of a screen goes.
5. **`tests/screens/`**: what the person does on the screen, from the first tap to what is saved. Extend the file of that
   screen, or add one for a new screen. [Which tests to write](../../../docs/engineering/principles.md#which-tests-to-write)
   says what is worth a test.

The example to follow is the wardrobe: `src/domain/wardrobe.ts`, `src/data/items.ts`, `src/features/wardrobe/`,
`src/routes/wardrobe/index.tsx` and `tests/screens/wardrobe.browser.test.tsx`.
For anything visible, use the skill `suitup-design` too.

Add a shadcn component with `pnpm dlx shadcn@latest add <name>` and fit it to the design tokens.

Run `pnpm check` after each layer. Done when: it passes, and a test fails if you break the new rule.

## 3. Show that it works

Follow the skill `suitup-verify`. Done when: `pnpm verify` passes and you used the feature in the running app.

## 4. Leave the documents true

- The product document says what the app does now.
- [The plan](../../../docs/plans/active/v1.md) loses the step when it is done, or gets what is still open.
- A [decision](../../../docs/decisions.md) is added or replaced when a choice would surprise the next reader.
- A known gap goes to [technical debt](../../../docs/plans/tech-debt.md).

[How to write them](../../../docs/engineering/harness.md#how-to-write-the-documents) is in the harness.

Done when: nothing in `docs/` contradicts the code you leave behind, and no sentence tells how it came to be so.
