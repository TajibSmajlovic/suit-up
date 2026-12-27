/** Every text the app shows. Components never hold text themselves, and lint checks that. */
export const copy = {
  appName: 'Klozet',
  mockLabel: 'Mock data',
  nav: {
    label: 'Main',
    today: 'Today',
    wardrobe: 'Wardrobe',
    suitUp: 'Suit up',
    add: 'Add',
    history: 'History',
  },
  today: {
    title: 'Today',
    emptyWardrobe: 'Your wardrobe is empty, so there is nothing to suggest yet.',
    notReady: 'Outfit suggestions are not ready yet.',
    openSettings: 'Settings',
  },
  wardrobe: {
    title: 'Wardrobe',
    empty: {
      title: 'Your wardrobe is empty',
      text: '15 to 20 items are enough to start, and you can import them all at once.',
      action: 'Add clothes',
    },
    sections: {
      hats: 'Hats',
      outerwear: 'Jackets and coats',
      tops: 'Tops',
      bottoms: 'Bottoms',
      footwear: 'Footwear',
      accessories: 'Accessories',
    },
    statuses: { laundry: 'In the laundry', stored: 'Stored' },
  },
  add: {
    title: 'Add clothes',
    notReady: 'Importing and entering clothes are not ready yet.',
  },
  history: {
    title: 'History',
    empty: {
      title: 'No outfits yet',
      text: 'When you wear a suggestion, tap “I wore this” and it shows up here.',
      action: 'Go to Today',
    },
  },
  settings: {
    title: 'Settings',
    back: 'Today',
    dataTitle: 'Your data',
    dataText: 'Your clothes and pictures are only on this phone.',
  },
  error: {
    title: 'This screen did not load',
    text: 'Try again. If it keeps happening, close Klozet and open it once more.',
    action: 'Try again',
  },
  notFound: { title: 'There is no such screen', action: 'Go to Today' },
} as const

export const pageTitle = (screen: string): string => `${screen} · ${copy.appName}`
