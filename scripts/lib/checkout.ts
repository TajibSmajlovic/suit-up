import { createHash } from 'node:crypto'

/** How many ports each kind of server may choose from. */
export const PORT_COUNT = 700

/**
 * A number below `PORT_COUNT` that this checkout keeps, because it comes from the folder's path.
 * Added to a first port, it lets several checkouts run and test at the same time.
 */
export const CHECKOUT_NUMBER =
  createHash('sha256').update(process.cwd()).digest().readUInt16BE() % PORT_COUNT
