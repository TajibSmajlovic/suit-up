# The AI prompt for one item

`src/domain/ai-prompt.ts` holds the text behind "Copy the prompt", and this page holds what it is based on. It was
not tried on any AI yet, so expect to change it after the first trial.

- The owner sends it with two pictures: a photo of the item, and the style sample `src/assets/style-sample.png` that
  the same screen saves.
- **Part 1 asks for the properties** as one JSON object, before the drawing, because some AIs stop writing after they
  have made a picture. The names and values are filled in from `src/domain/item.ts`, so a new type or material
  reaches the prompt by itself. The explanations between them are written by hand.
- **Part 2 asks for the drawing.** All poses are from the front and as worn, so that the drawings fit on
  [the figure](avatar.md).
- The background is one flat pink, `#FF2FA8`, because no clothing has it and it can be cut away. The app does not do
  that: such a drawing shows with its background, and the figure cannot wear it. We draw the clothes ourselves now, so
  a new item gets its real drawing in a [package](import.md#importing-again).

`parseAnswer` in `src/domain/package.ts` takes the first JSON object out of whatever the AI wrote around it. A value
that the app does not know becomes a missing one, as in [a package](import.md#the-file).
