/** Around the choices. The first name stands on the edge of the screen, although its button reaches further. */
export const TABS = '-mx-2.5 flex flex-wrap'

/** One of a few choices in a row, underlined when it is on. `TAB_NAME` goes inside `TAB`. */
export const TAB =
  'group flex h-12 min-w-12 press items-center px-2.5 whitespace-nowrap text-muted-foreground aria-pressed:font-bold aria-pressed:text-foreground aria-[current=page]:font-bold aria-[current=page]:text-foreground'

export const TAB_NAME =
  'border-b-2 border-transparent py-1 group-aria-pressed:border-foreground group-aria-[current=page]:border-foreground'
