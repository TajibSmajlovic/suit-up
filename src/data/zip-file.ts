import { strFromU8, unzipSync } from 'fflate'

import { MOST_ITEMS } from '@/domain/package.ts'
import { parseJson } from '@/domain/parse-json.ts'

/** Far above any real wardrobe, and low enough that a broken file cannot fill the phone's memory. */
const LARGEST_FILE = 20 * 1024 ** 2
const LARGEST_ZIP = 500 * 1024 ** 2
/** Two pictures for every item, with room for the folders and what else a computer puts in a zip. */
const MOST_FILES = 3 * MOST_ITEMS

/** The files in a zip by their names. The names come from outside, so they only find a file in here. */
export type ZipContents = ReadonlyMap<string, Uint8Array<ArrayBuffer>>

/** @returns nothing when the file is not a zip, is damaged, or unpacks into too much. */
export async function readZip(file: Blob): Promise<ZipContents | undefined> {
  if (file.size > LARGEST_ZIP) return undefined

  const bytes = await file.bytes()
  let fileCount = 0
  let unpackedSize = 0
  try {
    const files = unzipSync(bytes, {
      filter: ({ originalSize }) => {
        fileCount += 1
        unpackedSize += originalSize
        if (fileCount > MOST_FILES || originalSize > LARGEST_FILE || unpackedSize > LARGEST_ZIP) {
          throw new Error('The zip is too large.')
        }

        return true
      },
    })

    return new Map(Object.entries(files))
  } catch {
    return undefined
  }
}

/** What a JSON file in the zip holds. It still has to be parsed with a schema. */
export function readJson(files: ZipContents | undefined, name: string): unknown {
  const bytes = files?.get(name)

  return bytes && parseJson(strFromU8(bytes))
}
