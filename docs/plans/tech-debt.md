# Technical debt

Known gaps that were left on purpose. Remove a row when it is fixed. Work with a date or an owner belongs in
a plan.

| Gap                                                                                                        | Effect                                                     | Fix it when                                           |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- |
| No "update is ready" message                                                                               | An app that is never fully closed stays on the old version | the app is used daily                                 |
| The icon is a placeholder                                                                                  | It works, but nobody chose it                              | before installing on the phone                        |
| Tested in Chromium only                                                                                    | Fine for the S23 Plus. Safari is unknown                   | someone gets an iPhone                                |
| Motion was not seen on a phone yet                                                                         | The Back gesture of Android is only simulated in a test    | the app is first on the phone                         |
| A refusal of persistent storage is not shown                                                               | The browser may clear the wardrobe when space runs out     | before real clothes go in                             |
| An outfit can be marked as worn only on its day, before the hours outside end                              | A forgotten day is missing in the history                  | The owner misses it in the trial                      |
| An item that the owner changed after an import is asked about again at the next import of the same package | One tap on "Keep mine" for each                            | it gets annoying: remember what the last package said |
