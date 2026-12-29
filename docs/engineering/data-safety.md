# Data safety

The browser holds the only copy of the wardrobe. There is no server to restore it from, only the backups that the owner saves.

## Where the real clothes are

The owner's clothes are at http://localhost:5180, in the browser on the owner's computer: 125 items with photos and drawings. That
address is `pnpm dev`, and it runs the code of this folder as it is at that moment.

- Never open, clear, import into or test on that address, and never start another server on that port. Everything that needs
  clothes works with the mock ones, on another port: `pnpm agent:start`.
- A change of [the database version](#database-versions) upgrades those clothes as soon as the page reloads, and there is no
  way back. Ask the owner for a backup first, before you save the file.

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
item as it is when it is saved, so nothing that the owner did meanwhile is overwritten.

An item that has lost its picture anyway still opens, with an empty place for it, so that it can get another one.

## Backup

`src/data/backup.ts` writes a zip with `backup.json` and the pictures, so it can be opened on any computer. It
holds every wardrobe, which item is in which, and the history. A restore replaces all of it in one transaction, or changes nothing.
When the picture of an item is missing, there is no backup, and the message names the item.

`checksums.json` in the zip holds a checksum of every other file, because one wrong byte in a picture would otherwise go
unnoticed. The app reads each new backup back before it hands it over, with the same code as a restore. A restore refuses
a backup with a wrong checksum, with the same id twice, or with an item that points to something that is not in it.

A backup has a version of its own. When a stored shape changes, there is a new property or a new value, or there is something new to keep, raise it, and keep reading every
older version: the file may be the only copy left. `src/data/old-backups/` holds a backup of every version before the
current one. Never edit them. When you raise the version, first add a backup made by the old code.

An app that meets a backup with a version above its own says that the app has to be updated first, and changes nothing. It
looks only at the version, because it cannot know the rest. Any other file that it cannot read is not a whole backup.

When stored data cannot be read, no screen opens. The error screen therefore offers a restore too, and always asks first,
because it cannot say what would be replaced.

Today reminds of a backup when there are clothes worth one and the last one is old. The numbers are a proposal, in
`src/domain/backup-reminder.ts`. After a restore, the last backup is the one that was restored.

## App updates

The service worker downloads an update in the background, and the update starts when the app is next
opened after being fully closed. Code never changes under an open screen.

## Data from outside

An import package and a backup are untrusted, also when the owner made them:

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

- Photos and clothes never leave the phone, unless the owner exports them.
- The phone is asked where it is only after a tap on "Use my location". `placeSchema` rounds every position to about
  1 km, so nothing more exact is stored or sent.
- Open-Meteo gets that position, and what is typed into the search for a town. Nothing else leaves the phone.
- Errors and logs hold ids, never names, notes or coordinates.

## Moving to another address

The clothes belong to one address in one browser, so the app at another address starts empty. The move goes through a backup:
save it at the old address, restore it at the new one, and compare the number of items before the old one is left.

- The permanent address is not chosen. It waits for the owner's explicit yes, see [Decisions](../decisions.md#product).
- The browser may clear the data of a page when the phone runs out of space. The app asks it not to, with
  `navigator.storage.persist()`: with every saved item, after a restore and when Settings opens, because Chrome says yes only to
  an app that is used or installed. Until then, Settings warns about it.
