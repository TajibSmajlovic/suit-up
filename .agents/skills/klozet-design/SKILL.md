---
name: klozet-design
description: Design, build or review anything visible in Klozet. Use for a screen, component, layout, color, text, icon, motion, empty or error state, and accessibility.
---

# Design a screen

## 1. Look before building

Read [the design system](../../../docs/design/design-system.md) and open the drawing of the screen from its list.
When the screen was never drawn, describe it to the owner in a few sentences or show a quick version first.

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

## 3. Check it with your eyes

Take screenshots at 384 × 832 as the skill `klozet-verify` describes, and compare them with the drawing.

- [ ] Every state from step 1, and the data states listed in the design system
- [ ] Text at 130 %
- [ ] A white and a black item are both clearly visible
- [ ] The last content clears the bottom navigation
- [ ] Every target is at least 48 × 48, and reachable with the keyboard with a visible focus
- [ ] New motion was seen in pictures of the middle of it, also with reduced motion
- [ ] The words follow the design system

Done when: every line is checked on a screenshot, not in the code.
