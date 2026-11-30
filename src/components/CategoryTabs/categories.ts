export const categories = [
  { id: 'popular', labelKey: 'categories.popular' },
  { id: 'now-playing', labelKey: 'categories.nowPlaying' },
  { id: 'coming-soon', labelKey: 'categories.comingSoon' },
  { id: 'classic', labelKey: 'categories.classic' },
  { id: 'new-releases', labelKey: 'categories.newReleases' },
  { id: 'seasonal', labelKey: 'categories.seasonal' },
] as const

export type CategoryId = (typeof categories)[number]['id']
