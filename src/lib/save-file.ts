/** Puts a file among the downloads of the phone. */
export function saveFile(file: Blob, name: string): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()

  // The browser has to read the file first, and it does not say when it is done.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
