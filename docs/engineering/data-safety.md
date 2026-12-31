# Data safety

The browser holds the working copy of the wardrobe. A [backup](#backup) is the only way to
restore it after losing browser data or [moving to another address](#moving-to-another-address).

## Where the real clothes are

`pnpm dev` serves the current checkout at `http://localhost:5180`. This is the address for real
clothes. A code change can affect them as soon as the page reloads.

- Leave that address and its server to the wearer. Use `pnpm agent:start` for development and testing
  with [mock data](harness.md#real-and-mock-data).
- Before saving a change to the [database version](#database-versions), save a backup there.
  Reloading the app can upgrade the database immediately. There is no downgrade step.

## Database versions

`src/data/database.ts` owns the version number. To change what is stored:

1. Raise `DATABASE_VERSION` and add an `if (oldVersion < n)` step that converts existing records. Old
   steps stay as they are: a test compares an upgraded database with a new one.
2. Extend the test in `src/data/database.browser.test.ts` with frozen records of the version you are
   leaving. Never edit frozen records: they stand for data that is already on the phone.
3. Try the upgrade once by hand in one tab: open mock clothes with the old code, then reload with the new code.

A new property that every item must have needs a new version too, because records are parsed strictly when read. A
record that does not parse stops the screen with an error instead of showing wrong clothes.

A new optional property, such as `hasGraphic`, and a new value of a property that is already there, such as another type or
color, need no new version of the database. Every stored record stays valid as it is, so there is nothing to convert. An old window that is still open cannot read an
item with the new property or value and shows the error screen until it is opened again, and a new version would not help it either.
A [backup](#backup) does get a new version, because an older app can meet that file at any time.

When two windows are open, the old one closes its connection as soon as the new one needs to upgrade.

## Writes

Everything that belongs together is written in one transaction, as `storeItems` does with a whole import and its
pictures: either all of it is stored or nothing. It also refuses an item whose wardrobe is gone, because no screen would
show it, and an item whose picture is neither new nor its own from before. Writing the same thing twice leaves the same
data.

What waits for an answer, such as the review of a package, holds only what is going to change. The rest comes from the
item as it is when it is saved, so nothing that was changed meanwhile is overwritten.

An item that has lost its picture anyway still opens, with an empty place for it, so that it can get another one.

## Backup

Use **Settings → Save a backup** to download a zip. Move it off the phone. The date in Settings
records when SuitUp started the download, or when the last restored file was created.
Check that the file reached your device. The browser does not report whether the download finished.

| File                                                              | Open it from           | Effect                                                                      |
| ----------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------- |
| [Import package](../product/import.md#the-file) with `items.json` | Add → Import a package | Review new items and changes before saving.                                 |
| Backup with `backup.json`                                         | Settings → Restore     | Replace all wardrobes, items, pictures and wear history in one transaction. |

The backup includes each wardrobe's place. Version 10 adds optional details about color and layers, favorite outfits and pairs to keep apart. Earlier backups open with automatic details and no saved preferences. Existing database records can omit these fields. The [browser's local settings](../../ARCHITECTURE.md#where-state-lives),
including hours outside, the open wardrobe selection, forecasts and the plans, stay on that device.

**Restore always asks before replacing data.** Even with no items, a phone can hold wardrobe
names, places and wear history. You can save a backup of those too. Choose **Keep what I have**
to cancel without changing anything.

### File checks and versions

[The backup code](../../src/data/backup.ts) reads each new zip back before offering it for download.
If a picture is missing, the message names the item. The current format includes `checksums.json`
with a checksum for every other file. Starting with version 3, a missing or incomplete list
makes the backup unreadable, and so does a file that is not in it. Keep the zip as it was downloaded: a computer
can add files of its own when it packs a folder again. A restore also checks for duplicate IDs and repeated outfits in
the history, and verifies each item's wardrobe and picture references before writing.

A wardrobe can contain more than one import package. The package item limit applies only to
imports. Both formats use the [zip limits](../../src/data/zip-file.ts) of 6,000 entries,
20 MiB per file and 500 MiB for the archive and its unpacked contents.

A backup has a version of its own. When a stored shape changes, there is a new property or a new value, or there is something new to keep, raise it, and keep reading every
older version: the file may be the only copy left. `src/data/old-backups/` holds a backup of every version before the
current one. Never edit them. When you raise the version, first add a backup made by the old code.

An app that meets a backup with a version above its own says that the app has to be updated first, and changes nothing. It
looks only at the version, because it cannot know the rest. Any other file that it cannot read is not a whole backup.

## App updates

The service worker downloads an update in the background, and the update starts when the app is next
opened after being fully closed. Code never changes under an open screen.

## Data from outside

An import package and a backup are untrusted, also when you made them:

- Parse all of it before writing anything. A file that cannot be read changes nothing in the wardrobe.
- Limit the number of files, the size of each file and the total size after unpacking.
- Use names from a zip only to look up entries in that zip.
- Show pictures only through `<img>` or `<image>`, where an SVG cannot run code.

`src/data/zip-file.ts` holds the limits, and every file that comes as a zip goes through it.

The production build has a Content Security Policy as the last line of defense: only the app's own files run or load,
and nothing can be sent to another address than those of the forecast. `tools/content-security-policy.ts` writes it, and
`tests/e2e/security-policy.spec.ts` proves both that the app works under it and that foreign code does not run. When a
feature needs another host, add exactly that host to `connect-src`.

## Private data

- Clothes, pictures and history stay in the browser unless the user exports a backup. Keep real
  wardrobe files out of the repository, including test fixtures and screenshots.
- The browser asks for the phone's location only after **Use my location**. [placeSchema](../../src/domain/place.ts)
  rounds coordinates to two decimal places before storage or a forecast request.
- [Open-Meteo](../product/suggestions.md#open-meteo) receives the town search text and the rounded
  position in separate requests. A saved wardrobe's place is sufficient for later forecasts.
- Keep names, notes and coordinates out of errors and logs. Use IDs.

## Moving to another address

A browser profile keeps separate storage for each origin. Changing the protocol, host or port
can make a wardrobe look empty. First check the address and browser profile.

1. At the old address, save a backup in Settings and keep a copy outside the browser.
2. Check the new address for data you want to keep. [Restore replaces it](#backup).
3. At the new address, choose **Settings → Restore** and select the backup. Check the item count,
   pictures and History against the original. Select the wardrobe and check **Hours outside**.
4. Keep the original data until you've checked the move. There is [no permanent address](../decisions.md#product) yet.

The browser may reclaim storage when space runs low. SuitUp calls `navigator.storage.persist()`
after saving items, after restoring a backup and when Settings opens with items present.
Settings warns if the browser declines. Keep a backup even if the browser grants the request.
