# Technical debt

Known gaps that were left on purpose. Remove a row when it is fixed. Work with a date or an owner belongs in
a plan.

| Gap                                                      | Effect                                                     | Fix it when                    |
| -------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------ |
| No "update is ready" message                             | An app that is never fully closed stays on the old version | the app is used daily          |
| The icon is a placeholder                                | It works, but nobody chose it                              | before installing on the phone |
| Tested in Chromium only                                  | Fine for the S23 Plus. Safari is unknown                   | someone gets an iPhone         |
| Reduced motion was checked in the styles, not on a phone | Low, there is almost no motion yet                         | the first real animation       |
