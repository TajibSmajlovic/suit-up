import type { Context, Rule } from '@oxlint/plugins'

const DISABLES = /^\s*(?:oxlint|eslint)-disable/
const HAS_REASON = / -- \S/

/** A check that is turned off for one line says why, so that the next reader can judge whether it still holds. */
export const disabledRules = { create: checkFile } satisfies Rule

function checkFile(context: Context) {
  return {
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        if (!DISABLES.test(comment.value) || HAS_REASON.test(comment.value)) continue

        context.report({
          loc: comment.loc,
          message:
            'disabled-rules: this line turns off a check without a reason. ' +
            'Fix: fix what the check found, or write the reason after " -- ". ' +
            'See docs/engineering/harness.md#when-you-change-it',
        })
      }
    },
  }
}
