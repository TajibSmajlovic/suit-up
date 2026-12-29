---
name: suitup-design
description: Design, build or review anything visible in SuitUp. Use for a screen, component, layout, color, text, icon, motion, empty or error state, and accessibility.
---

# Design a screen

## 1. Look before building

Read [the design system](../../../docs/design/design-system.md) and look at the screen in the running app. When it is not
built yet, open its drawing from the list there. When it was never drawn either, describe it to the owner in a few sentences
or show a quick version first.

Done when: you can name the one main action of the screen and what it looks like when empty, loading, full
and broken.

## 2. Build it

- Start from what exists: `src/components/screen.tsx`, `src/components/ui/` and the tokens in `src/app.css`.
- Real elements first: a link navigates, a button acts, a list is a list. An icon button gets a name from
  `src/lib/copy.ts`.
- Colors, text sizes and shadows come from tokens. A new value gets a token, and a new color pair gets a row
  in `tests/theme/contrast.test.ts`.
- Screens already move when they change. What can be pressed gets the class `press`. Read "Motion" in the
  design system before you animate anything else.

## 3. Take away

Go through every text, label, line and box that you added or changed, and ask what the owner would not know without it.
Remove what has no answer. "What a screen says" and "Words" in the design system are the rules.

Then open the screen beside one that already exists. Edges, heights of buttons, names and icons match, or the
design system says why not.

Done when: you can answer that question for each text that stays.

## 4. Check it with your eyes

Take screenshots at 384 × 832 as the skill `suitup-verify` describes, and compare them with the ones from before your change.

- [ ] Every state from step 1, and the data states listed in the design system
- [ ] A white and a black item are both clearly visible
- [ ] The last content clears the bottom navigation
- [ ] Every target is at least 48 × 48, and reachable with the keyboard with a visible focus
- [ ] On Today, also at 384 × 744 with 48 px for the buttons of Android: `Emulation.setSafeAreaInsetsOverride`
- [ ] New motion was seen in pictures of the middle of it, also with reduced motion
- [ ] A name, a value and a message in their longest form still have a gap to the edge and to what stands beside them

Done when: every line is checked on a screenshot, not in the code.
