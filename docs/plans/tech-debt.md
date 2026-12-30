# Technical debt

These are known gaps. Remove an entry when it's fixed. Work with an owner or a date belongs in the
[version 1 plan](active/v1.md).

## On the phone

| Gap                                                   | Effect                                                                                                                      | Revisit when                                                |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| The app icon is a placeholder.                        | Android uses it for the installed app and splash screen.                                                                    | Before installing on the phone.                             |
| Motion has only been tested in Chromium.              | [Navigation tests](../../tests/e2e/navigation.spec.ts) simulate the Android Back gesture.                                   | On the first phone run.                                     |
| No update notification.                               | An app left open keeps running the old version.                                                                             | Once SuitUp is used daily.                                  |
| No Safari coverage.                                   | Behavior on iOS is unknown.                                                                                                 | If an iPhone becomes a target.                              |
| Suit up can take several seconds in a large wardrobe. | On the development machine, 100 compatible items took under half a second and 150 took about three seconds in cool weather. | If a phone shows a noticeable delay, consider a web worker. |

## During the trial

| Gap                                                                                                        | Effect                                                                                                                                    | Revisit when                                                         |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [Wore it](../product/suggestions.md#history) records today's outfit only.                                  | A missed day cannot be filled in later. In the evening, check [Tonight](../product/suggestions.md#forecast) if Today is showing tomorrow. | If the owner misses a day during the trial.                          |
| [Importing the same package again](../product/import.md#importing-again) asks about edits made in the app. | Each difference needs another **Keep mine**.                                                                                              | If it becomes tedious, consider remembering the last package values. |

## Development

| Gap                                                                                           | Effect                                     | Revisit when                                                                                 |
| --------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Lint can miss React Compiler skips for `?.`, `??` or `? :` inside `try`.                      | A working component can miss memoization.  | When the faster compiler in `@vitejs/plugin-react` is stable, align lint and build versions. |
| `pnpm check` can exceed the [15-second target](../engineering/harness.md#when-you-change-it). | Screen tests account for most of the wait. | If a run exceeds 30 seconds or the check gets skipped.                                       |
